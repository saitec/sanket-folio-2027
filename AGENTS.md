# For agents

Vite, React, TypeScript, Tailwind. Exported as plain files.

- Words: `src/content.ts`. Looks: `src/styles.css`. Sections: `src/components/sections.tsx`.
- The big machine: `src/components/Drive.tsx`. The others: `Machine.tsx` loads and draws, `rigs.ts` is how each moves. `PayRun.tsx` is the two payments. `Wheel.tsx` is one small wheel in a line of words.
- Baking machines: `tools/oven/` (`toys.py` is the designs). `python tools/oven/bake.py --draft coin` for a quick look, without `--draft` for the real one. It writes `public/toys/` and `lib/toys.json`. Then `python tools/stills.py` and `node tools/drive.mjs`.
- Pictures of what you changed: `node tools/shots.mjs phone dark .hero`. For the README: `node tools/gallery.mjs` and `node tools/film.mjs`.

- What does not exist yet is a line drawing (`data/plans.json`, written by the oven from the same shapes as the machine). Pressing it builds it.

- Going live: a push to `main` does it (`.github/workflows/live.yml`). Done means `npm run build && npm run check` passes and the workflow is green.

## Rules

1. The page says "I", because it is Sanket's. Never put a claim in Sanket's mouth that Sanket has not made in public. Quotes are word for word and linked.
2. One family of colour: purples, greys, black and white. Violet is Polygon's, orchid is Polaris's.
3. No gears. The fine work is a watch's: engraved dials, a balance wheel and hairspring, a world-time ring. Anything that turns is lit by `src/lib/lathe.ts`, never a baked picture that is rotated. Each machine really works. Nothing floats behind the words.
4. Plain words, no long dashes.
5. Every machine works from the keyboard and holds still for people who ask for less motion.
6. Each moment has its own sound (`tonette`). Never on hover, scroll or load.
7. Every path goes through `asset()`.
