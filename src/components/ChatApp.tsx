"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { AgentSource, ReasoningTrace } from "@/lib/agent/types";
import ReasoningTracePanel from "@/components/ReasoningTracePanel";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

function newId(prefix: string) {
  return `${prefix}:${Math.random().toString(16).slice(2)}`;
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function ChatApp() {
  const [query, setQuery] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reasoningTrace, setReasoningTrace] = useState<ReasoningTrace | null>(null);
  const [sources, setSources] = useState<AgentSource[]>([]);
  const [pending, setPending] = useState(false);
  const [mobileTab, setMobileTab] = useState<"chat" | "trace">("chat");

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const quickPokemon = useMemo(() => ["Pikachu", "Charizard", "Mewtwo", "Gengar", "Mimikyu"], []);
  const quickActions = useMemo(
    () => [
      {
        label: "Random",
        onPick: () => `Ceritakan fakta menarik tentang ${pickRandom(quickPokemon)}`,
      },
      { label: "Compare", onPick: () => `Bandingkan ${quickPokemon[0]} vs ${quickPokemon[1]}` },
      { label: "Lore", onPick: () => `Ceritakan lore di balik ${quickPokemon[4]}` },
      { label: "Vibe", onPick: () => `Pokemon yang vibes-nya misterius dan gelap` },
    ],
    [quickPokemon]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pending, mobileTab]);

  async function sendQuery() {
    const q = query.trim();
    if (!q || pending) return;

    setPending(true);
    setMobileTab("chat");

    const userMsg: ChatMessage = { id: newId("u"), role: "user", text: q };
    setMessages((prev) => [...prev, userMsg]);
    setQuery("");

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: q }),
      });

      const json: any = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || "Request failed");
      }

      setReasoningTrace(json.reasoningTrace);
      setSources(json.sources);
      setMessages((prev) => [...prev, { id: newId("a"), role: "assistant", text: String(json.text ?? "") }]);
    } catch (e: any) {
      const msg = String(e?.message ?? e ?? "Unknown error");
      setMessages((prev) => [
        ...prev,
        {
          id: newId("a"),
          role: "assistant",
          text: `Maaf, terjadi error saat memproses: ${msg}`,
        },
      ]);
      setReasoningTrace(null);
      setSources([]);
    } finally {
      setPending(false);
    }
  }

  function resetChat() {
    setQuery("");
    setMessages([]);
    setReasoningTrace(null);
    setSources([]);
    setPending(false);
    setMobileTab("chat");
  }

  const chatPane = (
    <section className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-auto pr-1">
        {messages.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/5 p-4">
            <div className="text-sm font-semibold text-white/90">Selamat datang di Agentic Pokedex</div>
            <div className="mt-2 text-sm text-white/65 leading-relaxed">
              Tanyakan apa saja tentang dunia Pokemon. Untuk melihat bagaimana saya berpikir, buka panel Reasoning Trace.
            </div>
            <div className="mt-3 text-xs font-mono text-white/60">
              Contoh: "Berapa base stats Pikachu?" atau "Ceritakan lore di balik Mimikyu".
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] rounded-xl bg-indigo-500/15 border border-indigo-300/20 p-3 text-sm text-white whitespace-pre-wrap"
                      : "max-w-[85%] rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white whitespace-pre-wrap"
                  }
                >
                  {m.text}
                  {m.role === "assistant" ? (
                    <div className="mt-3 flex items-center gap-2 text-xs text-white/60">
                      <button
                        type="button"
                        className="underline hover:text-white"
                        onClick={() => setMobileTab("trace")}
                      >
                        Show Trace
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>
            ))}

            {pending ? (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-xl bg-white/5 border border-white/10 p-3 text-sm text-white/80 whitespace-pre-wrap">
                  Memproses...
                </div>
              </div>
            ) : null}
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3">
        <div className="flex flex-wrap gap-2">
          {quickActions.map((a) => (
            <button
              key={a.label}
              type="button"
              disabled={pending}
              onClick={() => setQuery(a.onPick())}
              className="text-xs rounded-full border border-white/15 bg-white/5 px-3 py-1 text-white/70 hover:text-white hover:bg-white/10 disabled:opacity-50"
            >
              {a.label}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
          <div className="flex gap-2">
            <textarea
              value={query}
              disabled={pending}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tanyakan sesuatu tentang Pokemon..."
              className="flex-1 resize-none bg-transparent outline-none text-sm text-white placeholder:text-white/40 min-h-[44px] max-h-[140px]"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendQuery();
                }
              }}
            />
            <button
              type="button"
              disabled={pending || !query.trim()}
              onClick={() => void sendQuery()}
              className="rounded-xl px-4 py-2 bg-indigo-500/20 border border-indigo-300/20 hover:bg-indigo-500/30 disabled:opacity-50 text-sm font-semibold text-white"
            >
              Send
            </button>
          </div>
          <div className="mt-2 text-xs text-white/55 font-mono">Enter untuk kirim, Shift+Enter untuk baris baru.</div>
        </div>
      </div>
    </section>
  );

  const tracePane = (
    <aside className="flex flex-col min-h-0">
      <ReasoningTracePanel reasoningTrace={reasoningTrace} sources={sources} />
    </aside>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <header className="p-4 flex items-center justify-between gap-3 border-b border-white/10 bg-background">
        <div className="flex items-center gap-3">
          <div className="text-sm font-semibold text-white/90">Agentic Pokedex Assistant</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetChat}
            className="text-xs rounded-xl border border-white/10 bg-white/5 px-3 py-1 text-white/70 hover:text-white"
          >
            Reset
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 lg:p-6 min-h-0">
        {/* Simpler layout: render both, but control mobile via lg:hidden */}
        <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 lg:items-stretch min-h-0">
          <div
            className={`${mobileTab === "chat" ? "block" : "hidden"} lg:block lg:flex-1 min-h-0`}
          >
            {chatPane}
          </div>
          <div
            className={`${mobileTab === "trace" ? "block" : "hidden"} lg:block lg:w-[40%]`}
          >
            {tracePane}
          </div>
        </div>
      </main>

      {/* Mobile tab bar */}
      <div className="lg:hidden border-t border-white/10 bg-background p-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={
              mobileTab === "chat"
                ? "flex-1 rounded-xl border border-indigo-300/20 bg-indigo-500/20 text-sm font-semibold text-white py-2"
                : "flex-1 rounded-xl border border-white/10 bg-white/5 text-sm text-white/70 py-2"
            }
          >
            Chat
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("trace")}
            className={
              mobileTab === "trace"
                ? "flex-1 rounded-xl border border-indigo-300/20 bg-indigo-500/20 text-sm font-semibold text-white py-2"
                : "flex-1 rounded-xl border border-white/10 bg-white/5 text-sm text-white/70 py-2"
            }
          >
            Reasoning
          </button>
        </div>
      </div>
    </div>
  );
}

