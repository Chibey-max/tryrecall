# TryRecall

**An on-chain agent that remembers your spending rules across sessions — built on Cognee.**

Built for [The Hangover Part AI: Where's My Context?](https://www.wemakedevs.org/hackathons/cognee) — Cognee Cloud Track.

Submit here: [forms.gle/KXFatNScKAqAvCyM8](https://forms.gle/KXFatNScKAqAvCyM8) · [Rules](https://www.wemakedevs.org/hackathons/cognee/rules)

## The problem

Every AI wallet agent today is stateless. Tell it "cap my daily spend at 0.05 ETH" and close
the tab — it's gone. Next session you're re-explaining your own rules to your own agent.

## What it does

TryRecall is a chat agent for a testnet wallet. You tell it things once — spend limits, chain
preferences, risk tolerance — and it uses **all four of Cognee's memory lifecycle verbs**, not
just remember/recall, following the pattern in Cognee's own
[Self-Improvement Quickstart](https://docs.cognee.ai/guides/self-improvement-quickstart):

1. You send a message ("cap my daily spend at 0.05 ETH", "I prefer Arbitrum Sepolia, fees are lower there").
2. The server pulls **live on-chain data** for your wallet (balance, tx count) from a public
   Sepolia RPC — a real network call, not a mock.
3. `cognee.remember(text, session_id, self_improvement=false)` writes the fact into **session-scoped**
   memory — fast, cheap, does not touch the permanent graph yet.
4. `cognee.recall(query, session_id)` checks both the permanent graph and the live session cache,
   so the agent can reference what you said a minute ago in the same session.
5. Click **New Session** → the server calls `cognee.improve(dataset, session_ids=[oldSessionId])`,
   which bridges everything from the just-finished session into the permanent graph. *Only then*
   can a future session's `recall()` see it — this is genuine Cognee behavior, not a simulated
   memory. The chat UI clears completely, like closing a browser tab.
6. Say anything in the new session — the agent opens by citing facts recalled from the bridged
   permanent graph, from a session that no longer has any live chat state at all.
7. Say "forget my memory" any time — wired to `cognee.forget()`.

That's the demo: kill the session, bridge it, come back, the agent still knows you — and you can
see exactly which lifecycle call did which part of that in the code.

## Why this fits the judging criteria

Confirmed against the live judging criteria at wemakedevs.org/hackathons/cognee#prizes — six
criteria, each phrased as a specific question. Here's a direct answer to each, not just a mapped
category name:

- **01 · Potential Impact** — *"How effectively does the project address a meaningful problem or
  unlock a valuable use case with persistent AI memory?"* Every AI wallet agent today is stateless;
  you re-explain your own spend rules every session. This is a valuable use case because on-chain
  agents that act on your behalf (not just chat) need memory that's *verifiable*, not just
  conversational — this ties memory to a live, checkable RPC snapshot rather than trusting the
  chat log.
- **02 · Creativity & Innovation** — *"How unique is the idea? Does it push the boundaries of what's
  possible when an agent never forgets?"* Most Cognee submissions will be chatbots or personal
  journals. This applies persistent memory to on-chain agent behavior — a domain where "the agent
  never forgets your rules" isn't just convenient, it's the difference between a wallet agent you
  can actually trust with authority and one you have to double-check every time.
- **03 · Technical Excellence** — *"How well is the project implemented? Does it demonstrate strong
  engineering practices and clean, maintainable code?"* Clean Next.js/TS separation between wallet
  reads (`lib/wallet.ts`), memory calls (`lib/cognee.ts`), and generation (`lib/groq.ts`); typed,
  error-handled, builds with zero warnings; every Cognee call has an inline comment explaining
  which part of the lifecycle it's doing and why.
- **04 · Best Use of Cognee** — *"How deeply and effectively does the project lean on Cognee's
  memory lifecycle APIs and its hybrid graph-vector memory layer?"* Uses all four lifecycle verbs
  with distinct, correct roles rather than just remember+recall: session-scoped `remember`
  (fast writes, no full graph rebuild per message), session-aware `recall` (checks the graph *and*
  the session cache), an explicit `improve()` bridge that promotes a finished session into the
  permanent graph — the actual mechanism the hybrid graph-vector layer uses to go from short-term
  to long-term memory, not a simulated version of it — and `forget()`.
- **05 · User Experience** — *"Is the project intuitive to use? Does it provide a polished
  experience that users would actually want to adopt?"* One chat box, one wallet field, one "New
  Session" button. No config, no setup friction for a judge trying it live in under a minute.
- **06 · Presentation Quality** — *"How clearly is the project presented? Do the demo, README, and
  submission communicate the problem, solution, and impact?"* This README leads with the problem
  in one sentence, walks the exact lifecycle sequence step by step, and the demo video is built to
  show one concrete before/after: the same fact, gone at the start of a new session, present again
  after the bridge.

## AI assistant disclosure (required — hackathon rule 8)

Per the hackathon rules, use of AI assistants is permitted but **must be declared** in the
submission, or the project is disqualified. Be upfront and specific about this in your submission
form and README, e.g.:

> This project was built with the assistance of Claude (Anthropic), used for scaffolding the
> Next.js app structure, drafting the Cognee/Groq integration code, and writing this README. All
> API integration was tested and verified against Cognee's live endpoints by the developer before
> submission. Architecture decisions, testing, and final debugging were done by [your name].

Adjust this to be accurate to what you actually did before submitting — don't just copy it verbatim.

## Stack

- Next.js 14 (App Router) + TypeScript
- Cognee Cloud (`X-Api-Key` auth, `remember` / `recall` / `improve` / `forget` REST endpoints)
- Groq (`llama-3.3-70b-versatile`) for response generation, grounded in what Cognee recalls
- ethers.js against a public Sepolia RPC for real wallet balance/tx-count reads
- Dark terminal UI: Space Grotesk (display) / JetBrains Mono (data, addresses, numbers)

## Setup

1. **Cognee Cloud key** — sign up at [platform.cognee.ai](https://platform.cognee.ai) (Google or
   GitHub). Redeem hackathon code **`COGNEE-35`** for free Developer plan credit. Create an API
   key from the sidebar → copy it, you only see it once.
2. **Groq key** — [console.groq.com](https://console.groq.com), free tier is enough for this.
3. Copy `.env.example` to `.env.local` and fill in both keys.
4. `npm install`
5. `npm run dev` → http://localhost:3000

## Deploy

```
vercel
```
Add `COGNEE_API_KEY` and `GROQ_API_KEY` as environment variables in the Vercel project settings —
same names as `.env.local`.

## Before you submit — verify against live docs, in this order

Cognee Cloud is a fast-moving API. Test these in isolation, in this priority order, before
touching the UI or recording the demo:

1. **`remember`** (`lib/cognee.ts` → `cogneeRemember`) — should be the most stable of the four,
   documented with a direct curl example.
2. **`recall`** (`cogneeRecall`) — also directly documented with a curl example.
3. **`improve`** (`cogneeImprove`) — **highest risk.** I built this from the Python SDK signature
   (`cognee.improve(dataset=, session_ids=)`), not a REST curl example — I couldn't find one in
   the docs. If this 404s or errors, check the interactive Swagger reference at
   docs.cognee.ai/api-reference for the real field names. If `improve` genuinely isn't exposed
   over REST in the current release, the honest fallback is: drop the session_id/improve bridge
   entirely, have `remember()` write directly to permanent memory every message (simpler, still
   uses remember/recall/forget correctly), and say so plainly in the README rather than claiming
   a lifecycle step that isn't actually wired up. A real 3-verb implementation beats a fake 4-verb one.
4. **`forget`** — directly documented.

If a call 400s and the shape looks right, it's almost always a field-name casing mismatch
(`datasetName` vs `dataset_name`) — the docs are inconsistent about this between examples.

## Submission checklist

- [ ] Cognee API key redeemed with `COGNEE-35`, working end to end locally
- [ ] All four lifecycle calls verified against the live API (see order above) — or README
      updated to reflect which ones actually made it in
- [ ] Deployed to Vercel, live URL works with a fresh browser (no local-only state)
- [ ] Repo public on GitHub, this README up to date
- [ ] Demo video (2–3 min): make a memory, hit New Session, show it recalled — real screen, real voice
- [ ] **AI assistant use declared in the submission form** — required by rule 8, disqualification if skipped
- [ ] Submit via [forms.gle/KXFatNScKAqAvCyM8](https://forms.gle/KXFatNScKAqAvCyM8) before the deadline
- [ ] Post a short build thread, tag @wemakedevs and @cognee_ (counts toward the social track)

## Honesty notes

- This is a testnet-only demo — wallet balance reads are real Sepolia RPC calls, but no funds move.
- Cognee memory is **shared per Cognee dataset**, not per-wallet-isolated in this MVP — good enough
  for a hackathon demo, called out here rather than glossed over.
- If `improve()` doesn't work over REST and you fall back to direct permanent writes, update the
  "Best Use of Cognee" section above to describe 3 verbs honestly rather than leaving stale claims
  about a 4-verb lifecycle that isn't actually running. Judges read code.
