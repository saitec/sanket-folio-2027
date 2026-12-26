# Sanket Shah

A personal site for Sanket Shah, head of investment at Polaris Fund. It is a draft for Sanket to read.

**Live draft: https://saitec.github.io/sanket-folio-2027/**

A coin turns the internet, and the internet turns the world. The see-through machines are rendered in Blender and moved in the browser on a canvas. The parts that turn (`src/lib/lathe.ts`) are lit live by a shader, so the light stays where it is while the metal goes round.

![The opening, by day](docs/hero-light.jpg)

| | |
|---|---|
| ![The opening, by night](docs/hero-dark.jpg) | ![One payment, two ways](docs/payment.jpg) |
| ![The Polygon logo as a ball track](docs/polygon.jpg) | ![What is still missing](docs/missing.jpg) |
| ![Interviews](docs/conversation.jpg) | <img src="docs/phone-hero.jpg" width="48%" alt="The opening on a phone"> <img src="docs/phone-missing.jpg" width="48%" alt="What is still missing, on a phone"> |

## Run it

```bash
npm install
npm run dev
npm run build && npm run check
```

`dist/` is plain files. Put it on any host.

- All the words: `src/content.ts`. Where each fact comes from is below.
- The numbers: `data/stablecoins.json`, from DefiLlama on 26 December 2026.
- How to work on it: `AGENTS.md`. Whose work is in it: `THIRD-PARTY.md`.

## Keeping it going

- **Change some words:** edit `src/content.ts`, then build and check. Anything new Sanket "says" needs a public source, added to the list below.
- **Change a machine:** its shape is in `tools/oven/toys.py`, its movement in `src/components/rigs.ts`. A new shape needs a bake in Blender. The steps are in `AGENTS.md`.
- **Update the numbers:** the page shows the day they were taken, so change the data and the sentence that quotes it together.
- **Before every push:** `npm run build && npm run check`. The check opens the real page on a laptop and a phone and presses everything. It needs Playwright with Chromium.

- **How it goes live:** every push to `main` is built, checked and copied to the `gh-pages` branch by `.github/workflows/live.yml`, which then compares the live files with the build. By hand: `npm run build && bash tools/live.sh`.
- **More on changing things:** `CONTRIBUTING.md`.

## Before it stops being a draft

- Sanket reads every line and says yes.
- Take `noindex` and the word "draft" out of `index.html`, and the draft line out of `src/content.ts`.
- Ask Polygon and Polaris about their logos, and check the two licences marked in `THIRD-PARTY.md`.

## Where the facts come from

The page speaks as Sanket. The big quote is word for word. **Everything else is written for Sanket from what Sanket said in public, so it needs a yes line by line.** The podcasts were read from machine transcripts.

- The miner, Bitcoin Mumbai, the price gap, JD and Sandeep, the first cheque, $40,000 a month, Plasma, Aave, the billion on zero-knowledge, and hiring: the DCo Podcast.
- Use the thing, promised and delivered, rigid founders, and the quick answers: HashTalk.
- Consumer apps on Polygon, and the Paris photo: [@sourcex44](https://x.com/sourcex44).

- Joining as an intern in 2018, strategy, and the zero-knowledge teams: [the DCo Podcast](https://www.decentralised.co/p/sanket-shah-from-polygon) and [HashTalk](https://hashtalks.substack.com/p/s3e5-from-inception-to-success-how-3a2).
- Hermez, August 2021: [CoinDesk](https://www.coindesk.com/business/2021/08/13/polygon-to-acquire-hermez-network-for-250m/). Mir, December 2021: [CoinDesk](https://www.coindesk.com/business/2021/12/09/polygon-acquires-ethereum-scaling-startup-mir-for-400m/).
- The job now, the thesis, the investments and their tags: [Polaris Fund](https://polaris.fund/).
- Who takes a cut, the two clocks, and what is missing: [Crypto Card Moats](https://polaris.fund/articles/crypto-card-moats) and [Crypto Card Flows](https://polaris.fund/articles/crypto-card-flows).
- How much people pay with stablecoins: [McKinsey and Artemis](https://www.mckinsey.com/industries/financial-services/our-insights/stablecoins-in-payments-what-the-raw-transaction-numbers-miss).
