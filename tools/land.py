"""Points spread evenly over the land, for the glass world. data/land-110m.json is Natural Earth, public domain."""
import json, math, pathlib
from shapely.geometry import Polygon, Point
from shapely.ops import unary_union
import shapely
R = pathlib.Path(__file__).parents[1]; t = json.loads((R / 'data/land-110m.json').read_text()); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']
arcs = []
for a in t['arcs']:
    x = y = 0; o = []
    for dx, dy in a: x += dx; y += dy; o.append((x * sx + tx, y * sy + ty))
    arcs.append(o)
def ring(r):
    o = []
    for i in r: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a if not o else a[1:]
    return o
P = []
for g in t['objects']['land']['geometries']:
    for q in ([g['arcs']] if g['type'] == 'Polygon' else g['arcs']): P.append(Polygon(ring(q[0]), [ring(h) for h in q[1:]]).buffer(0))
land = unary_union(P); shapely.prepare(land); N = 2600; out = []
for i in range(N):
    lat = math.degrees(math.asin(1 - 2 * (i + .5) / N)); lon = (i * 137.50776405 + 180) % 360 - 180
    if land.contains(Point(lon, lat)) and lat > -62 and not (-17 < lat < -16 and round(lon, 1) in (-147.1, -9.6, -94.6, 95.5)):  # those four are a mistake in the shape of Fiji
        out += [round(lon, 1), round(lat, 1)]
(R / 'data/land.json').write_text(json.dumps(out, separators=(',', ':'))); print(len(out) // 2)
