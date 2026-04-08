"use client";

import type { AgentSource, ReasoningTrace } from "@/lib/agent/types";
import TraceStepCard from "@/components/TraceStepCard";

export default function ReasoningTracePanel(props: {
  reasoningTrace: ReasoningTrace | null;
  sources: AgentSource[];
}) {
  const { reasoningTrace, sources } = props;

  if (!reasoningTrace) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold text-white/80">Reasoning Trace</div>
        <div className="mt-2 text-sm text-white/60 font-mono">Belum ada pertanyaan.</div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold text-white/80">Reasoning Trace</div>
        <div className="mt-3 text-xs text-white/60 font-mono">
          Query: <span className="text-white/90">{reasoningTrace.query}</span>
        </div>

        <div className="mt-4 space-y-3">
          {reasoningTrace.steps.map((s, idx) => (
            <TraceStepCard key={s.id} step={s} defaultExpanded={idx < 2} />
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold text-white/80">Summary</div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono text-white/70">
          <div className="rounded-lg border border-white/10 bg-black/20 px-2 py-2">
            Total: {reasoningTrace.summary.totalMs}ms
          </div>
          <div className="rounded-lg border border-white/10 bg-black/20 px-2 py-2">
            API Calls: {reasoningTrace.summary.apiCalls}
          </div>
          <div className="rounded-lg border border-white/10 bg-black/20 px-2 py-2">
            RAG Chunks: {reasoningTrace.summary.ragChunks}
          </div>
          <div className="rounded-lg border border-white/10 bg-black/20 px-2 py-2">
            Confidence: {Math.round(reasoningTrace.summary.confidence * 100)}%
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/5 p-4">
        <div className="text-sm font-semibold text-white/80">Sources</div>
        <div className="mt-3 space-y-2">
          {sources.length ? (
            sources.map((s, idx) => (
              <div key={`${s.label}-${idx}`} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <div className="text-xs font-semibold text-white/85">{s.label}</div>
                {s.url ? (
                  <div className="text-[11px] text-white/60 font-mono mt-1 break-all">
                    {s.url}
                  </div>
                ) : null}
                {s.snippet ? (
                  <div className="text-xs text-white/70 mt-2 font-mono whitespace-pre-wrap">
                    {s.snippet}
                  </div>
                ) : null}
              </div>
            ))
          ) : (
            <div className="text-sm text-white/60 font-mono">Tidak ada sumber yang bisa ditampilkan.</div>
          )}
        </div>
      </div>
    </div>
  );
}

