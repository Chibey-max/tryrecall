"use client";

import { useState, useRef, useEffect } from "react";
import { GraphIcon, GraphLogo } from "@/components/GraphIcon";

interface ChatMessage {
  role: "user" | "agent" | "system";
  text: string;
  recalled?: string[];
  memoryError?: boolean;
}

export default function Home() {
  const [address, setAddress] = useState("");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [renderKey, setRenderKey] = useState(0);
  const isFirstMessageOfChat = useRef(true);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send() {
    if (!input.trim() || !address.trim() || loading) return;

    const userMsg: ChatMessage = { role: "user", text: input };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    const isNewSession = isFirstMessageOfChat.current;
    isFirstMessageOfChat.current = false;

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userMsg.text, address, isNewSession }),
      });
      const data = await res.json();

      if (data.error) {
        setMessages((m) => [...m, { role: "system", text: `Error: ${data.error}` }]);
      } else {
        setMessages((m) => [
          ...m,
          {
            role: "agent",
            text: data.reply,
            recalled: data.recalled,
            memoryError: Boolean(data.memoryError),
          },
        ]);
      }
    } catch (e: any) {
      setMessages((m) => [...m, { role: "system", text: `Network error: ${e.message}` }]);
    } finally {
      setLoading(false);
    }
  }

  function newChat() {
    setMessages([
      {
        role: "system",
        text: "new chat started — memory in Cognee is untouched, it was already saved permanently.",
      },
    ]);
    isFirstMessageOfChat.current = true;
    setRenderKey((k) => k + 1);
  }

  return (
    <main className="min-h-screen bg-base hud-grid flex flex-col items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <header className="mb-8">
          <div className="inline-flex items-center gap-2 bg-accent/10 border border-accent rounded-full px-3 py-1 mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            <span className="text-[10px] tracking-widest uppercase text-accent">
              The Hangover Part AI &times; Cognee
            </span>
          </div>

          <div className="flex items-center gap-3">
            <GraphLogo size={28} />
            <h1 className="font-display font-bold text-2xl text-ink tracking-tight">
              TryRecall
              <span className="text-accent accent-glow">_</span>
              <span className="text-accent accent-glow cursor-blink">|</span>
            </h1>
          </div>
          <p className="text-dim text-sm mt-2">
            An on-chain agent that never wakes up with no memory of last night.
          </p>
        </header>

        <div className="mb-4">
          <label className="text-xs text-dim uppercase tracking-wide">
            Sepolia testnet address
          </label>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="0x..."
            className="w-full mt-1 bg-panel border border-line rounded px-3 py-2 text-ink text-sm focus:outline-none focus:border-accent"
          />
        </div>

        <div
          key={renderKey}
          className="hud-frame border border-line rounded bg-panel h-[420px] overflow-y-auto scrollbar-thin p-4 flex flex-col gap-3"
        >
          {messages.length === 0 && (
            <p className="text-dim text-sm">
              Tell it something — a spend limit, a chain preference. Then hit{" "}
              <span className="text-accent">New Chat</span> and say hi again.
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "text-right" : "text-left"}>
              {m.role === "system" ? (
                <div className="inline-flex items-center gap-2 text-dim italic text-xs">
                  <GraphIcon size={11} />
                  {m.text}
                </div>
              ) : (
                <div
                  className={
                    "inline-block rounded px-3 py-2 text-sm max-w-[85%] " +
                    (m.role === "user"
                      ? "bg-line text-ink"
                      : m.memoryError
                      ? "bg-base border border-red-500/60 text-ink"
                      : "bg-base border border-line text-ink")
                  }
                >
                  {m.memoryError && (
                    <div className="mb-1.5 text-xs font-bold text-red-400 uppercase tracking-wide">
                      ⚠ memory write/recall failed
                    </div>
                  )}
                  {m.text}
                  {m.recalled && m.recalled.length > 0 && (
                    <div className="mt-2 pt-2 border-t border-line flex items-center gap-1.5 text-xs text-accent">
                      <GraphIcon size={11} />
                      recalled from graph memory · {m.recalled.length} node(s)
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="mt-3 flex gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            placeholder="cap my daily spend at 0.05 ETH..."
            className="flex-1 bg-panel border border-line rounded px-3 py-2 text-ink text-sm focus:outline-none focus:border-accent"
          />
          <button
            onClick={send}
            disabled={loading}
            className="bg-accent text-base px-4 py-2 rounded text-sm font-bold disabled:opacity-50"
          >
            {loading ? "..." : "Send"}
          </button>
        </div>

        <div className="mt-4 flex justify-between items-center">
          <button onClick={newChat} className="text-xs text-dim underline hover:text-ink">
            New chat
          </button>
          <span className="text-[10px] text-dim tracking-wide">
            remember &middot; recall &middot; forget
          </span>
        </div>
      </div>
    </main>
  );
}