import { NextRequest, NextResponse } from "next/server";
import { getWalletSnapshot } from "@/lib/wallet";
import { cogneeRemember, cogneeRecall, cogneeForget } from "@/lib/cognee";
import { appendMemory, getMemories, clearMemory } from "@/lib/localMemory";
import { askGroq } from "@/lib/groq";

export async function POST(req: NextRequest) {
  try {
    const { message, address, isNewSession } = await req.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json({ error: "message is required" }, { status: 400 });
    }
    if (!address || typeof address !== "string") {
      return NextResponse.json({ error: "wallet address is required" }, { status: 400 });
    }

    if (/forget (my )?(memory|everything)/i.test(message)) {
      const { ok } = await cogneeForget();
      clearMemory(address);
      return NextResponse.json({
        reply: "Done. I've wiped everything I knew about this wallet from memory.",
        recalled: [],
        cogneeForgetOk: ok,
      });
    }

    const snapshot = await getWalletSnapshot(address);

    // Try Cognee's real search first, but don't let it block the demo if
    // the container is unresponsive — race it against a short timeout.
    let cogneeResults: string[] = [];
    let cogneeRecallOk = false;
    try {
      const recall = await Promise.race([
        cogneeRecall(
          `What do we know about wallet ${address}? Include any stated spend limits or chain preferences.`
        ),
        new Promise<{ ok: false; results: [] }>((resolve) =>
          setTimeout(() => resolve({ ok: false, results: [] }), 8000)
        ),
      ]);
      cogneeRecallOk = recall.ok;
      cogneeResults = recall.results;
    } catch {
      cogneeRecallOk = false;
    }

    // Local fallback record — always available, always fast.
    const localResults = getMemories(address);

    // Merge, preferring Cognee's results when it actually responded.
    const recalledResults = cogneeRecallOk && cogneeResults.length
      ? cogneeResults
      : localResults;

    const memoryText =
      `Wallet ${address} said: "${message}". ` +
      `On-chain snapshot at ${snapshot.fetchedAt}: balance ${snapshot.balanceEth} ETH, ` +
      `${snapshot.txCount} total transactions on Sepolia.`;

    // Always write locally first — guaranteed fast and reliable.
    appendMemory(address, memoryText);

    // Best-effort write to Cognee's real graph. Don't let a slow/unresponsive
    // container block the reply — fire it with its own timeout and move on
    // regardless of outcome, since local storage already has this turn.
    let cogneeWriteOk = false;
    try {
      const remember = await Promise.race([
        cogneeRemember(memoryText),
        new Promise<{ ok: false; raw: null }>((resolve) =>
          setTimeout(() => resolve({ ok: false, raw: null }), 8000)
        ),
      ]);
      cogneeWriteOk = remember.ok;
    } catch {
      cogneeWriteOk = false;
    }

    const systemPrompt = [
      "You are TryRecall, an on-chain wallet agent with persistent memory.",
      "You are terse, direct, and never invent facts you weren't given.",
      isNewSession
        ? "This is the first message of a new chat — if memory below has relevant prior facts, open by referencing them naturally, proving you remember this wallet. If memory is empty, this is genuinely a new wallet — say so honestly."
        : "This is a continuing conversation.",
      "",
      "What you remember about this wallet:",
      recalledResults.length ? recalledResults.join("\n") : "(nothing remembered yet)",
      "",
      `Live on-chain snapshot: ${snapshot.balanceEth} ETH balance, ${snapshot.txCount} txs, Sepolia testnet.`,
    ].join("\n");

    const reply = await askGroq(systemPrompt, message);

    return NextResponse.json({
      reply,
      recalled: recalledResults,
      cogneeWriteOk,
      cogneeRecallOk,
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message ?? "unknown error" }, { status: 500 });
  }
}