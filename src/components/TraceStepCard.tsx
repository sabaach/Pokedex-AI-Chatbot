"use client";

import { useMemo, useState } from "react";
import type { TraceStep } from "@/lib/agent/types";

function statusLabel(status: TraceStep["status"]): string {
  if (status === "success") return "[OK]";
  if (status === "failed") return "[FAIL]";
  return "[SKIP]";
}

export default function TraceStepCard(props: { step: TraceStep; defaultExpanded?: boolean }) {
  const { step, defaultExpanded = false } = props;
  const [expanded, setExpanded] = useState(defaultExpanded);

  const detailsText = useMemo(() => {
    if (!step.details) return "";
    try {
      return JSON.stringify(step.details, null, 2);
    } catch {
      return "";
    }
  }, [step.details]);

  return (
    <div className="rounded-xl border border-white/10 bg-white/5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full text-left px-3 py-2 flex items-center justify-between gap-2"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-white/80">{statusLabel(step.status)}</span>
            <span className="text-sm font-semibold truncate text-white">{step.title}</span>
          </div>
          {typeof step.durationMs === "number" ? (
            <div className="text-xs text-white/60 mt-1">{`Duration: ${step.durationMs}ms`}</div>
          ) : (
            <div className="text-xs text-white/60 mt-1">{"Duration: -"}</div>
          )}
        </div>
        <div className="text-white/60 text-xs">{expanded ? "Collapse" : "Expand"}</div>
      </button>

      {expanded ? (
        <div className="px-3 pb-3">
          {step.logs?.length ? (
            <div className="mt-2 space-y-1">
              {step.logs.map((l, idx) => (
                <div key={idx} className="text-xs font-mono text-white/80">
                  <span className="text-white/60">{l.label}:</span>{" "}
                  <span className="text-white break-words">{l.value}</span>
                </div>
              ))}
            </div>
          ) : null}

          {detailsText ? (
            <pre className="mt-2 text-[12px] leading-5 font-mono text-white/70 whitespace-pre-wrap break-words bg-black/20 rounded-lg border border-white/10 p-2">
              {detailsText}
            </pre>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

