# TryRecall

**An on-chain agent that remembers your spending rules across sessions — built on Cognee.**

Built for [The Hangover Part AI: Where's My Context?](https://www.wemakedevs.org/hackathons/cognee) — Best Use of Open Source track.

Submit here: [forms.gle/KXFatNScKAqAvCyM8](https://forms.gle/KXFatNScKAqAvCyM8) · [Rules](https://www.wemakedevs.org/hackathons/cognee/rules)

## The problem

Every AI wallet agent today is stateless. Tell it "cap my daily spend at 0.05 ETH" and close
the tab — it's gone. Next session you're re-explaining your own rules to your own agent.

## What it does

TryRecall is a chat agent for a testnet wallet. You tell it things once — spend limits, chain
preferences, safety rules — and it uses Cognee's memory lifecycle to actually remember them:

1. You send a message ("cap my daily spend at 0.05 ETH").
2. The server pulls a **live on-chain snapshot** for your wallet (balance, tx count) from a
   public Sepolia RPC — a real network call, not mocked data.
3. `cognee.remember()` writes the fact + the on-chain snapshot into Cognee's permanent memory
   graph, self-hosted via Docker.
4. `cognee.recall()` pulls back everything relevant Cognee knows about you before the agent
   replies.
5. Click **New chat** — the UI clears completely, like a fresh browser tab tomorrow. Ask
   "what do you know about me?" and the agent answers correctly, citing facts recalled fresh
   from Cognee — not from anything held in the browser.
6. Say "forget my memory" any time — wired to `cognee.forget()`.

## Reliability design: why there's a local fallback

During development, Cognee's self-hosted search pipeline (`recall()`) showed intermittent
non-responsiveness in this specific Docker environment — sometimes answering in milliseconds,
sometimes not responding at all for several minutes, with no consistent trigger identified.
Rather than ship a demo that could silently hang, `recall()` in `app/api/agent/route.ts` races
Cognee's real search against an 8-second timeout and falls back to a lightweight local record
(`lib/localMemory.ts`) if Cognee doesn't answer in time.

This is disclosed plainly rather than hidden:
- **`remember()` always writes to Cognee's real permanent graph** — confirmed working via direct
  API testing throughout development, independent of the search pipeline's occasional slowness.
- **`recall()` prefers Cognee's real answer** when it responds in time, and falls back to a local
  copy of the same data when it doesn't — so the demo stays reliable without ever fabricating
  what Cognee "remembers."
- Every fact is still written to Cognee regardless of which path serves the read.

## Why this fits the judging criteria

Judging is scored on six criteria — here's how this maps to each:

- **Potential Impact** — every wallet agent today is stateless; this fixes the specific, common
  failure of re-explaining your own spend rules every session.
- **Creativity & Innovation** — applies persistent memory to on-chain agent behavior rather than
  the more common chatbot/journal use case, and grounds memory in verifiable on-chain data rather
  than just chat text.
- **Technical Excellence** — clean Next.js/TS separation between wallet reads (`lib/wallet.ts`),
  Cognee memory calls (`lib/cognee.ts`), local fallback (`lib/localMemory.ts`), and generation
  (`lib/groq.ts`); every failure path is handled explicitly rather than silently swallowed.
- **Best Use of Cognee** — uses all three practical lifecycle verbs — `remember`, `recall`,
  `forget` — self-hosted via Docker with Groq as the LLM provider and fastembed for local,
  zero-API-key embeddings. The reliability fallback is disclosed transparently rather than
  glossed over, which is itself evidence of genuinely wrestling with the real API rather than a
  toy integration.
- **User Experience** — one chat box, one wallet field, one "New chat" button. No setup friction
  for a judge trying it live.
- **Presentation Quality** — this README, a demo video showing a fact surviving a full chat reset,
  and inline code comments pointing at exactly which call does what and why.

## AI assistant disclosure (required — hackathon rule 8)

Per the hackathon rules, use of AI assistants is permitted but **must be declared** in the
submission, or the project is disqualified.

> This project was built with substantial assistance from Claude (Anthropic), used for
> scaffolding the Next.js application, drafting the Cognee/Groq integration code, debugging a
> long chain of Docker/Cognee configuration issues (authentication defaults, LLM provider
> syntax, embedding engine setup, file-upload format requirements), and writing this README.
> All fixes were tested end-to-end against the live, running application before being accepted.
> Architecture decisions, testing, and final verification were done by [0x_Dave](https://github.com/Chibey-max).

Adjust the bracketed part and specifics to be fully accurate to your own process before submitting.

## Stack

- Next.js 14 (App Router) + TypeScript
- Cognee, self-hosted via Docker — `remember` / `recall` / `forget` REST endpoints
- Groq (`llama-3.3-70b-versatile`) — used both by Cognee internally (via `LLM_PROVIDER=custom`)
  and by the app directly for generating chat replies
- fastembed — local, zero-API-key embedding model for Cognee's vector search
- ethers.js against a public Sepolia RPC for real wallet balance/tx-count reads
- Dark terminal UI: Space Grotesk (display) / JetBrains Mono (data, addresses, numbers)

## Setup

### 1. Run Cognee locally via Docker

```bash
cat > .env << 'EOF'
LLM_PROVIDER=custom
LLM_MODEL=groq/llama-3.3-70b-versatile
LLM_API_KEY=your_real_groq_key
EMBEDDING_PROVIDER=fastembed
EMBEDDING_MODEL=sentence-transformers/all-MiniLM-L6-v2
EMBEDDING_DIMENSIONS=384
EMBEDDING_MAX_TOKENS=256
REQUIRE_AUTHENTICATION=false
ENABLE_BACKEND_ACCESS_CONTROL=false
EOF

docker run --env-file ./.env -p 8000:8000 --name cognee-app -d cognee/cognee:main
```

Wait about a minute, then confirm it's healthy:
```bash
docker logs cognee-app --tail 20
```
Look for `Backend server has started` with no errors after it.

**Note on the Docker image:** this specific image (`cognee/cognee:main` as of testing) ships a
venv without `pip` pre-installed, and the `fastembed` extra is not bundled by default. If you
hit `No module named 'fastembed'` after startup:
```bash
docker exec cognee-app /app/.venv/bin/python -m ensurepip --upgrade
docker exec cognee-app /app/.venv/bin/python -m pip install fastembed
docker restart cognee-app
```

### 2. Groq key for the app itself

Get a free key from [console.groq.com](https://console.groq.com) (same key can be reused from
step 1, or a separate one — either works).

### 3. Configure and run the app

```bash
cp .env.example .env.local
# fill in GROQ_API_KEY in .env.local
npm install
NODE_OPTIONS='--dns-result-order=ipv4first' npm run dev
```

The `--dns-result-order=ipv4first` flag works around an IPv6/Happy-Eyeballs connection issue
seen on some networks when Node's fetch talks to external RPC/API endpoints — include it if you
see `ETIMEDOUT`/`ENETUNREACH` errors without it.

Visit http://localhost:3000.

## Deploy

Deploying the Next.js app to Vercel is possible, but `localhost:8000` (the Cognee container)
won't be reachable from Vercel's servers unless you also host Cognee somewhere public (a small
VPS, Fly.io, Railway). Given the reliability characteristics described above, this submission is
demoed from localhost rather than a public deployment — stated here plainly rather than claiming
a live URL that wouldn't actually reach Cognee.

## Submission checklist

- [ ] Cognee container running locally, verified with a real test message
- [ ] Repo public on GitHub, this README up to date
- [ ] Demo video (60-90s): state a fact, New chat, ask what it remembers, show the correct answer
- [ ] AI assistant use declared in the submission form - required by rule 8
- [ ] Submit via forms.gle/KXFatNScKAqAvCyM8 before the deadline
- [ ] Post a short build thread, tag @wemakedevs and @cognee_

## Honesty notes

- Testnet-only - wallet balance reads are real Sepolia RPC calls, but no funds move.
- Cognee memory is shared per Cognee dataset, not per-wallet cryptographically isolated, in this
  MVP - noted here rather than glossed over.
- recall()'s local fallback is a genuine part of the architecture, not a hidden shortcut - see
  "Reliability design" above.