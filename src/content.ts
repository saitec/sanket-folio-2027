/** Every word on the page. It speaks as Sanket, so each claim comes from something Sanket has said or published: see README.md. Lines in quotation marks are word for word. */
const DCO = "https://www.decentralised.co/p/sanket-shah-from-polygon", HASH = "https://hashtalks.substack.com/p/s3e5-from-inception-to-success-how-3a2", post = (id: string) => `https://x.com/sourcex44/status/${id}`;
export const site = {
  name: "Sanket Shah",
  asOf: "26 December 2026",
  nav: [["Thesis", "#start"], ["Polygon", "#polygon"], ["Investing", "#investing"], ["Contact", "#contact"]] as const,
  hero: {
    title: ["Money moves the internet.", "The internet moves the world."],
    line: "I'm Sanket Shah. I work where those two meet: payments and stablecoins.",
    hint: "Turn the coin",
  },
  me: { portrait: "Drawn for the DCo Podcast, 2024" },
  /** The chapters, for the list that follows you down the page */
  chapters: [["start", "A slow bitcoin"], ["payment", "One payment, two clocks"], ["dollars", "Dollars went first"], ["polygon", "What Polygon taught me"], ["investing", "What I look for"], ["gaps", "What is still missing"]] as const,
  start: {
    title: "It started with a slow bitcoin.",
    gap: { low: "Costs less here", high: "Costs more here", slow: "Send it slowly", fast: "Send it fast", ready: "One bitcoin, two prices. Send it across.", going: "On its way", late: "It got there. The gap had already closed.", made: "It got there while the gap was still open." },
    body: [
      "I began as a bitcoin miner and helped run a group called Bitcoin Mumbai. It was a small WhatsApp chat, there to talk about crypto.",
      "Around 2017 the same bitcoin had different prices in different countries. You could buy it in one place, sell it in another, and make more than ten percent. Everybody could see the gap. Few could use it, because bitcoin was slow and expensive to move, and the gap closed before the money arrived.",
      "JD, who was in the group, had an idea for moving bitcoin between exchanges faster. I introduced JD to Sandeep, and wrote one of their first cheques. The idea changed shape a few times. It became Matic, and then Polygon.",
      "People remember Polygon for games, art and loyalty points. I remember that it began with money that could not get there in time.",
    ],
  },
  payment: {
    title: "One payment, two clocks.",
    body: [
      "Tap a card and you get a yes in seconds, so you can leave with your coffee. The money itself can take three days. On the way it passes the card's issuer, the network and the shop's provider, and each keeps a little.",
      "Send a stablecoin and the money arrives with the yes. You pay a network fee. If the shop wants local money, someone takes a cut to swap it.",
    ],
    run: { you: "You", shop: "The shop", desks: ["Issuer", "Network", "Provider"], card: "By card", chain: "Onchain", press: "Press the card to pay", pay: "Pay", again: "Pay again", ready: "Ready", note: "A drawing of who is paid and who waits, not of how much." },
  },
  dollars: {
    title: "Dollars went first.",
    body: [
      "At the start of 2021 there were $27 billion of stablecoins. Now there are $281 billion.",
      "Almost none of it is spent in shops. And people in crypto think more people use it than really do. That is the part that interests me: how much is left to build.",
    ],
  },
  polygon: {
    title: "What Polygon taught me.",
    intro: "I did deals, marketing, some finance, and the hiring before we had anyone to do the hiring. These are the things I kept.",
    lessons: [
      ["app", "Use the thing.", "JD and Sandeep did not set out to build a network. They were building an app, ran into the problem, and fixed the problem. Plenty of people with opinions about apps have never used one."],
      ["purse", "Stay cheap until it works.", "At one point the whole company ran on about $40,000 a month. We could not afford to be anything but practical: see what people use, then do more of that."],
      ["house", "Make it easy to move in.", "Our first design was clever, and developers had to learn a new way to write for it. Few did. The next one ran their Ethereum code as it was, and they could move in with very little work."],
      ["sides", "Pay for the side that is missing.", "A lending market needs borrowers. With Aave, we paid people to borrow. The money in apps on Polygon went from about $100 million to nearly $10 billion in months."],
      ["bag", "If you cannot learn it in time, buy it. Then leave it alone.", "Zero-knowledge proofs let a cheap, fast chain prove to Ethereum that its sums are right. Hardly anyone could build them. So we spent close to a billion dollars to bring three teams together, and for the first year we did not touch their plans."],
    ] as const,
    teams: [
      ["Hermez", "Joined in August 2021, for $250 million."],
      ["Mir", "Joined in December 2021, for 250 million MATIC."],
      ["Miden", "Mostly one person when it joined."],
    ] as const,
    ask: "Add the three teams",
    done: "All three are in.",
    said: DCO,
    paris: ["Polygon Connect, Paris, July 2022", post("1548972884055707649")] as const,
    after: "By the summer of 2023 Reddit, Starbucks, Nike and DraftKings were building on it.",
    afterLink: post("1675757879935254529"),
  },
  investing: {
    title: "What I look for.",
    intro: "Polaris is the family office fund of Sandeep Nailwal, who co-founded Polygon. We invest from the first idea to tokens that already trade. I ask founders three things.",
    asks: [
      ["What did you promise, and what did you deliver?", "It is a simple way to tell projects apart when the market is bad."],
      ["Who is it for?", "Start with the person using it and work back to the chain. Starting with the chain gets you something nobody asked for."],
      ["Will you change your mind?", "Early founders can be very rigid. Matic changed more than once. I would not call it a pivot. It was being practical about what people responded to."],
    ] as const,
    said: "It’s surprising to see DApps not think about the users first",
    saidBy: "Me, on X, September 2023. DApps are crypto apps",
    saidLink: post("1697515719645376920"),
  },
  backed: {
    title: "What Polaris has backed",
    /** The four groups are ours. The tags are Polaris's. */
    groups: [
      ["coin", "Dollars and what they earn", [
        ["OpenEden", "Real-world assets onchain, and a dollar", "https://openeden.com/", ["2024"]],
        ["Cap", "Issues a dollar of its own, cUSD", "https://cap.app/", ["seed", "2024"]],
        ["TruFin", "Interest for big companies that hold crypto, now TruYields", "https://www.trufin.io/", ["advisor", "2023", "2024"]],
      ]],
      ["card", "Getting them into people's hands", [
        ["ether.fi", "Crypto you can spend with a card", "https://www.ether.fi/", ["series a", "advisor", "2024"]],
        ["Jambo", "Phones made for life onchain", "https://www.jambo.technology/", ["seed", "2022"]],
      ]],
      ["net", "The pipes underneath", [
        ["LayerZero", "Moves assets from chain to chain", "https://layerzero.network/", ["series a", "2022"]],
        ["Wormhole", "Connects apps across chains", "https://wormhole.com/", ["2022"]],
        ["Pyth", "Market prices, in real time", "https://www.pyth.network/", ["strategic", "2023"]],
        ["Babylon", "Borrow against bitcoin without moving it", "https://babylonlabs.io/", ["series a", "2024"]],
      ]],
      ["polaris", "Further out", [
        ["Parallel", "A science fiction world, and the games in it", "https://parallel.life/", ["2021"]],
        ["Saga", "AI agents for characters and brands", "https://www.saga.xyz/", ["seed", "advisor", "2024"]],
      ]],
    ] as const,
    note: "A selection. The tags are Polaris's. On my own, I also backed Polysynth's first round in 2021.",
  },
  gaps: {
    title: "What is still missing.",
    body: "At Polaris we wrote down what still stands between crypto and a card reader. There are six things. I have built three here. Press the others to build them.",
    list: [
      ["rules", "The rules, in one place", "Identity checks, sanctions and audits, done once and used everywhere."],
      ["router", "A router for currencies", "It finds the best price to swap, wherever that is, and locks it."],
      ["credit", "Credit against crypto", "Spend without selling, with limits that keep the loan safe."],
      ["company", "A card company in a box", "Everything it takes to launch in a new country, the local ways to pay included."],
      ["privacy", "Privacy the law can accept", "Show what a regulator needs to see and nothing else."],
      ["earns", "Money that earns while it waits", "It sits in something safe, and is back the moment you spend it."],
    ] as const,
    done: "That was the easy way. Building one for real?",
    write: "Write to me",
    credit: ["From Crypto Card Moats, by my colleague Darshan Gandhi", "https://polaris.fund/articles/crypto-card-moats"] as const,
  },
  asked: {
    title: "In conversation.",
    list: [
      ["The question I ask everyone", "What are your top five apps? I mean the ones you really use."],
      ["The book I read in college", "Zero to One, by Peter Thiel."],
      ["Who I look up to in crypto", "Satoshi. A lot of what was written back then still holds."],
      ["If it were not crypto", "Consumer products. Anything people pick up and use."],
    ] as const,
    from: ["Four quick answers, from HashTalk in 2023", HASH] as const,
  },
  more: {
    first: ["An hour on the DCo Podcast, 2024", DCO] as const,
    list: [
      ["From inception to success", "HashTalk podcast, 2023, 25 minutes", HASH],
      ["The endgame for Polygon", "Questions and answers with Ignas, 2023, for subscribers", "https://www.ignasdefi.com/p/the-endgame-for-polygon-an-ama-with"],
      ["Crypto card moats", "Polaris research, December 2025", "https://polaris.fund/articles/crypto-card-moats"],
      ["Crypto card flows", "Polaris research, September 2025", "https://polaris.fund/articles/crypto-card-flows"],
    ] as const,
  },
  contact: {
    title: "Making money move?",
    body: "Tell me what you are building.",
    mail: "investments@polaris.fund",
    links: [["X", "https://x.com/sourcex44"], ["Telegram", "https://t.me/sourcex"], ["Polaris Fund", "https://polaris.fund/"]] as const,
  },
  foot: "A draft for Sanket to read and correct. Stablecoin numbers are from DefiLlama on 26 December 2026.",
};
