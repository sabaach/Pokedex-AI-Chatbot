export type IntentLevel = 1 | 2 | 3 | 4;

export type IntentClassification = {
  level: IntentLevel;
  keywords: string[];
  confidence: number; // 0..1
};

export type TraceLog = {
  label: string;
  value: string;
};

export type TraceStepStatus = "success" | "failed" | "skipped";

export type TraceStep = {
  id: string;
  title: string;
  status: TraceStepStatus;
  durationMs?: number;
  logs?: TraceLog[];
  details?: Record<string, unknown>;
};

export type ReasoningTrace = {
  query: string;
  intent: IntentClassification;
  steps: TraceStep[];
  summary: {
    totalMs: number;
    apiCalls: number;
    ragChunks: number;
    confidence: number; // 0..1
    sources: string[];
  };
};

export type AgentSource = {
  label: string;
  url?: string;
  snippet?: string;
};

export type AgentResponse = {
  text: string;
  sources: AgentSource[];
  reasoningTrace: ReasoningTrace;
};

