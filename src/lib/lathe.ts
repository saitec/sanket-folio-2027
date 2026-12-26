import relief from "../../lib/relief.json";
import { asset } from "@/lib/asset";

/** Parts that turn are lit here, live, by the same window that lit the baked ones. A picture of a letter carries its
    shadow round with it. This one leaves the shadow and the shine where the light puts them.
    One WebGL canvas does every part on the page. Each machine copies what it needs into its own picture. */
export type Kind = "dollar" | "at" | "balance" | "needle" | "barley" | "weave" | "rose" | "reed" | "band";
/** r: for the cut dials and edges, how far out they go, in units. turn: clockwise. night: 0 day, 1 dark. lit: how hard the lamp inside is burning */
export type Part = { kind: Kind; x: number; y: number; turn: number; r?: number; inner?: number; n?: number; night?: number; lit?: number; /** scale */ s?: number };

const VERT = `#version 300 es
in vec2 q; uniform float span; out vec2 p; void main(){ p = q * span; gl_Position = vec4(q, 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 p; out vec4 o;
uniform sampler2D map; uniform float size, high, angle, night, lit, R, inner, n; uniform int kind;
const vec3 KEY = vec3(-.52, .66, .54);
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// The studio: bright towards the top left, dark towards the bottom right, a long window and a dim strip across from it
float room(vec3 d){
  float h = dot(d, KEY) * .5 + .5, v = mix(.20, .06, smoothstep(0., .22, h));
  v = mix(v, .10, smoothstep(.22, .45, h)); v = mix(v, .17, smoothstep(.45, .62, h)); v = mix(v, 1.5, smoothstep(.76, .89, h)); return mix(v, 2.2, smoothstep(.89, 1., h));
}
float window(vec3 d){ return smoothstep(.955, .985, dot(d, normalize(vec3(-6., 7.5, 6.)))) * 3.5 + smoothstep(.985, .995, dot(d, normalize(vec3(7., -8., 4.5)))) * 1.3; }
float mirror(vec3 N){ vec3 d = reflect(vec3(0., 0., -1.), N); return room(d) + window(d); }
// Metal that was brushed one way shines across the brushing
float brushed(vec3 N, vec2 across, float w){ float s = 0., k = 0.; for (int i = -5; i <= 5; i++) { float t = float(i) / 5., g = exp(-t * t * 2.2); s += g * room(reflect(vec3(0., 0., -1.), normalize(N + vec3(across * t * w, 0.)))); k += g; } return s / k; }

float cut(vec2 q){ // engine turning: the depth of the cut at a point
  float r = length(q), t = atan(q.y, q.x);
  if (kind == 4) { float k = r / 4.7; return .62 * abs(sin(3.14159 * k)) * (.45 + .55 * cos(36. * t + 3.14159 * floor(k))); }
  if (kind == 5) { float L = 17. * log(max(r, 5.)); return min(abs(sin(24. * t + L)), abs(sin(24. * t - L))) * .0165 * r; }
  if (kind == 6) return .8 * abs(sin((r + 2.6 * cos(12. * t)) * .72));
  float side = clamp(min(R - r, r - inner) / 2.4, 0., 1.), dome = sqrt(side * (2. - side));
  if (kind == 7) return 2.7 * dome * (.56 + .44 * clamp(1.7 * cos(n * t), -1., 1.));
  return 2.2 * dome;
}
vec4 tap(vec2 q, float lod){ vec2 u = q / size + .5; if (min(min(u.x, u.y), min(1. - u.x, 1. - u.y)) < 0.) return vec4(.5, .5, 0., 0.); return textureLod(map, vec2(u.x, 1. - u.y), lod); }
vec3 film(vec3 c){ c = max(c, 0.); c = c / (1. + max(c - .72, 0.) * .55); return pow(min(c, 1.), vec3(1. / 2.2)); }

void main(){
  mat2 M = rot(angle); vec2 q = M * p; vec3 c = vec3(0.); float a = 0.;
  float px = length(fwidth(p));
  if (kind >= 4) { // plates and edges
    float r = length(p); a = clamp((R - r) / px + .5, 0., 1.) * clamp((r - inner) / px + .5, 0., 1.);
    if (a < .004) { o = vec4(0.); return; }
    float e = max(px * .75, .16), h = cut(q); vec2 g = vec2(cut(q + vec2(e, 0.)) - cut(q - vec2(e, 0.)), cut(q + vec2(0., e)) - cut(q - vec2(0., e))) / (2. * e);
    g *= kind < 7 ? min(1., 1.6 / (.6 + px)) : 1.; g = clamp(g, -1.6, 1.6);
    vec3 N = normalize(vec3(-(g * M), 1.)); vec2 out_ = p / max(r, .001);
    float shine = kind < 7 ? mix(brushed(N, out_, .55), mirror(N), .26) : mix(brushed(N, out_, .3), mirror(N), .6);
    c = vec3(.80, .795, .82) * shine * (kind < 7 ? 1.02 : .92) + .035;
    if (kind < 7) c *= 1. - .30 * smoothstep(R - 7., R, r) * (.5 + .5 * dot(out_, normalize(KEY.xy))); // the lip stands over the plate
    c = mix(c, c * vec3(.62, .54, .86) + vec3(.045, .012, .10) * lit, night * .72);
    o = vec4(film(c) * a, a); return;
  }
  // The shadow falls to the bottom right, softer the further it falls
  float sh = 0., k = 0.; float up = kind == 2 ? 7. : kind == 3 ? 9. : 13.;
  float texel = size / float(textureSize(map, 0).x);
  for (int i = 1; i <= 7; i++) { float t = float(i) / 7.; vec2 s = M * (p - vec2(.80, -.98) * up * t); float w = 1.15 - .55 * t; sh += w * tap(s, log2(max(1., (px + up * t * .55) / texel))).a; k += w; }
  sh = smoothstep(0., 1., sh / k) * (kind == 2 ? .42 : .50);
  vec4 m = tap(q, log2(max(1., px / texel)));
  vec4 wide = tap(q, log2(max(1., (px + 3.) / texel)));
  vec2 s = (m.a > .01 ? m.rg : vec2(.5)) * 2. - 1.; s = clamp(s, -.96, .96); vec3 N = vec3(s * M, 0.); N.z = sqrt(max(.05, 1. - dot(N.xy, N.xy))); N = normalize(N);
  float ink = m.a, diff = max(0., dot(N, normalize(KEY))), rim = pow(1. - N.z, 2.2), open = clamp(.62 + .38 * wide.a + .6 * (m.b - wide.b), .4, 1.1);
  if (kind <= 1) { // enamel, with a lamp in it for the night
    vec3 body = vec3(.052, .012, .135) * (.35 + 1.5 * diff) + vec3(.10, .035, .26) * rim; float f = .045 + .95 * pow(1. - N.z, 5.);
    vec3 day = body * open + mirror(N) * f * 1.25 + vec3(.30, .20, .52) * room(reflect(vec3(0., 0., -1.), N)) * .10;
    vec3 glow = mix(vec3(.12, .03, .46), vec3(.80, .52, 1.), smoothstep(.35, 1., m.b)) * (.50 + .55 * diff + .45 * lit); vec3 dusk = glow + mirror(N) * f * .9;
    c = mix(day, dusk, clamp(night * .92 + lit * .55, 0., 1.));
    float halo = max(0., tap(q, log2(8. / texel)).a) * (1. - ink) * (night * .30 + lit * .30); sh *= 1. - .35 * night; 
    vec3 bg = vec3(.62, .36, 1.) * halo; float A = ink + (1. - ink) * sh * (1. - halo); o = vec4(film(c) * ink + bg * (1. - ink), max(A, 0.)); return;
  }
  if (kind == 2) c = vec3(.90, .885, .93) * mix(room(reflect(vec3(0., 0., -1.), N)), mirror(N), .7) * open + .03;
  else { vec3 base = q.x > 0. ? vec3(.17, .035, .52) : vec3(.70, .69, .72); if (q.x > 0.) base = mix(base, vec3(.72, .45, 1.) , clamp(night * .8 + lit * .6, 0., 1.)); c = base * (.32 + .95 * diff) * open + mirror(N) * (.05 + .8 * pow(1. - N.z, 5.)) * 1.2; }
  float A = ink + (1. - ink) * sh; o = vec4(film(c) * ink, A);
}`;

const KINDS: Record<Kind, number> = { dollar: 0, at: 1, balance: 2, needle: 3, barley: 4, weave: 5, rose: 6, reed: 7, band: 8 };
const SHEET = 2048, ROOM = 1.34;
export type Lathe = { /** Lights these parts and puts them on ctx. k: canvas pixels to a unit */ draw(ctx: CanvasRenderingContext2D, parts: Part[], k: number): void };

let made: Promise<Lathe | null> | undefined;
export const lathe = () => (made ??= make().catch(() => null));

async function make(): Promise<Lathe | null> {
  const canvas = document.createElement("canvas"); canvas.width = SHEET; canvas.height = SHEET / 2;
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, preserveDrawingBuffer: false }); if (!gl) return null;
  let lost = false; canvas.addEventListener("webglcontextlost", () => { lost = true; });
  const prog = gl.createProgram()!;
  for (const [t, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return null; } gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(prog, "q"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["span", "size", "high", "angle", "night", "lit", "R", "inner", "n", "kind"].map((n) => [n, gl.getUniformLocation(prog, n)]));
  const maps: Record<string, WebGLTexture> = {};
  await Promise.all(Object.keys(relief).map(async (n) => {
    const b = await createImageBitmap(await (await fetch(asset(`/relief/${n}.webp`))).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" });
    const t = (maps[n] = gl.createTexture()!); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); b.close();
  }));
  return {
    draw(ctx, parts, k) {
      if (lost) return;
      const spots: [number, number, number, Part][] = []; let x = 0, y = 0, row = 0;
      gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const p of parts) {
        const m = relief[p.kind as keyof typeof relief] as { size: number; high: number } | undefined, span = m ? (m.size / 2) * ROOM : p.r! + 1, scale = p.s ?? 1, w = Math.min(SHEET / 2, Math.ceil(span * 2 * k * scale));
        if (x + w > SHEET) { x = 0; y += row + 2; row = 0; } if (y + w > SHEET / 2) continue;
        gl.viewport(x, SHEET / 2 - y - w, w, w); gl.scissor(x, SHEET / 2 - y - w, w, w); gl.enable(gl.SCISSOR_TEST);
        if (m) gl.bindTexture(gl.TEXTURE_2D, maps[p.kind]);
        gl.uniform1i(u.kind, KINDS[p.kind]); gl.uniform1f(u.span, span); gl.uniform1f(u.size, m?.size ?? 1); gl.uniform1f(u.high, m?.high ?? 1); gl.uniform1f(u.angle, -p.turn); gl.uniform1f(u.night, p.night ?? 0); gl.uniform1f(u.lit, p.lit ?? 0); gl.uniform1f(u.R, p.r ?? 0); gl.uniform1f(u.inner, p.inner ?? 0); gl.uniform1f(u.n, p.n ?? 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3); spots.push([x, y, w, p]); x += w + 2; row = Math.max(row, w);
      }
      ctx.save(); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      for (const [sx, sy, w, p] of spots) ctx.drawImage(canvas, sx, sy, w, w, p.x * k - w / 2, p.y * k - w / 2, w, w);
      ctx.restore();
    },
  };
}
