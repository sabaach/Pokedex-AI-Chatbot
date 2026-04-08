import type { IntentClassification, IntentLevel } from "./types";

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function includesAny(queryLower: string, needles: string[]): boolean {
  return needles.some((n) => queryLower.includes(n));
}

function extractKeywords(query: string): string[] {
  const words = query
    // Avoid Unicode property escapes (\p{...}) because tsconfig targets ES5.
    .replace(/[^a-zA-Z0-9\s._-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  // Light normalization for trace readability.
  const normalized = words.map((w) => {
    const clean = w.replace(/^[^a-zA-Z0-9._-]+|[^a-zA-Z0-9._-]+$/g, "");
    return clean.length > 24 ? clean.slice(0, 24) + "…" : clean;
  });

  // Dedup while preserving order.
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of normalized) {
    const key = k.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(k);
  }
  return out.slice(0, 10);
}

function detectPokemonNames(query: string): string[] {
  // Works best for queries that keep standard capitalization (e.g. "Pikachu").
  const m = query.match(/\b[A-Z][a-zA-Z0-9._-]*\b/g);
  if (!m) return [];

  // Keep unique, stable.
  const seen = new Set<string>();
  const out: string[] = [];
  for (const x of m) {
    const key = x.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(x);
  }
  return out.slice(0, 3);
}

export function classifyIntent(query: string): IntentClassification {
  const q = query.trim();
  const ql = q.toLowerCase();

  const hasNumericFacts =
    includesAny(ql, ["base stat", "base stats", "hp", "attack", "defense", "speed", "sp. atk", "sp. def", "sp atk", "sp def"]) ||
    /\b\d+\b/.test(ql);
  const hasDirectAttributes =
    includesAny(ql, ["tipe", "type", "ability", "abilities", "move", "moves", "lemah", "weakness"]);

  const hasCompare = includesAny(ql, ["bandingkan", "compare", "tertinggi", "terkuat", "top", "paling", "vs", "versus"]);
  const hasVibe =
    includesAny(ql, ["vibes", "vibe", "vibes-nya", "vibe-nya", "mood", "cocok", "ninja", "stealth", "gelap", "misterius", "wizard", "samurai"]);
  const hasLoreDeep =
    includesAny(ql, ["lore", "sejarah", "ceritakan", "cerita", "kenapa", "asal-usul", "origin", "hubungan", "trivia", "perang", "myth", "legendary"]);

  const pokemonNames = detectPokemonNames(q);

  let level: IntentLevel = 1;
  let confidence = 0.55;

  if (hasLoreDeep && (pokemonNames.length >= 1 || ql.length > 20)) {
    level = 4;
    confidence = 0.86;
  } else if (hasVibe) {
    level = 3;
    confidence = 0.82;
  } else if (hasCompare) {
    level = 2;
    confidence = 0.78;
  } else if (hasNumericFacts || hasDirectAttributes) {
    level = 1;
    confidence = 0.9;
  } else {
    // Ambiguous but still answerable via lore search.
    level = 3;
    confidence = 0.6;
  }

  // Hybrid detection: both structured facts and lore cues.
  const hasBoth = (hasNumericFacts || hasDirectAttributes) && hasLoreDeep;
  if (hasBoth) {
    // Treat as Level 2/3 depending on presence of comparative.
    level = hasCompare ? 2 : 3;
    confidence = 0.75;
  }

  const keywords = Array.from(new Set([...extractKeywords(q), ...pokemonNames.map((p) => p.toLowerCase())]));

  return {
    level,
    keywords,
    confidence: clamp01(confidence),
  };
}

