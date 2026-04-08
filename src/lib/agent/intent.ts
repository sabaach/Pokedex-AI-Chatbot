import type { IntentClassification, IntentLevel } from "./types";

/* ------------------------------------------------------------------ */
/*  Gemini-powered Intent Classifier                                  */
/*  Uses gemini-2.5-flash to classify user queries into 4 levels      */
/* ------------------------------------------------------------------ */

const INTENT_SYSTEM_PROMPT = `Kamu adalah intent classifier untuk Agentic Pokedex Assistant.
Tugasmu: menganalisis query pengguna dan mengklasifikasikannya ke dalam salah satu dari 4 level intent.

## Level Intent

### Level 1 — Factual Lookup
Query yang meminta data faktual/statistik spesifik tentang satu Pokemon.
Contoh: "Berapa base stats Pikachu?", "Tipe apa Charizard?", "Apa ability Gengar?", "Moves Dragonite", "HP Mewtwo"

### Level 2 — Comparative & Analytical
Query yang membandingkan 2+ Pokemon atau meminta analisis/ranking.
Contoh: "Bandingkan Charizard vs Dragonite", "Siapa yang lebih kuat Mewtwo atau Rayquaza?", "Top 5 Pokemon tipe api", "Pokemon terkuat generasi 1"

### Level 3 — Vibe-Based & Descriptive
Query yang mencari rekomendasi Pokemon berdasarkan tema, mood, atau deskripsi abstrak.
Contoh: "Pokemon yang vibes-nya misterius dan gelap", "Pokemon cocok untuk ninja", "Rekomendasikan Pokemon yang cute", "Pokemon bertema samurai"

### Level 4 — Lore & Trivia
Query yang meminta cerita, sejarah, lore, asal-usul, atau trivia mendalam tentang Pokemon.
Contoh: "Ceritakan lore Mimikyu", "Kenapa Cubone memakai tengkorak?", "Sejarah perang Groudon vs Kyogre", "Hubungan Mew dan Mewtwo", "Trivia unik tentang Ditto"

## Aturan
- Tentukan level (1-4) yang paling sesuai.
- Berikan confidence score 0.0-1.0 berdasarkan seberapa jelas intent-nya.
- Extract keywords penting dari query (nama Pokemon, kata kunci utama).
- Jika query ambigu, default ke level yang paling masuk akal.

## Output Format
Jawab HANYA dalam format JSON berikut, tanpa teks lain:
{"level": <1|2|3|4>, "keywords": ["keyword1", "keyword2"], "confidence": <0.0-1.0>}`;

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

/**
 * Classify intent using Gemini 2.5 Flash.
 * Falls back to simple keyword-based classification if API call fails.
 */
export async function classifyIntent(query: string): Promise<IntentClassification> {
  try {
    return await classifyWithGemini(query);
  } catch (e) {
    console.warn("[Intent] Gemini classification failed, using keyword fallback:", (e as Error).message);
    return classifyWithKeywords(query);
  }
}

/* ------------------------------------------------------------------ */
/*  Gemini-based classification                                       */
/* ------------------------------------------------------------------ */

async function classifyWithGemini(query: string): Promise<IntentClassification> {
  const apiKey = requireEnv("GEMINI_API_KEY");
  const model = process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash";
  const modelPath = model.startsWith("models/") ? model : `models/${model}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/${modelPath}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: INTENT_SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: query }],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 256,
        responseMimeType: "application/json",
      },
    }),
  });

  const json: any = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = json?.error?.message ?? JSON.stringify(json).slice(0, 200);
    throw new Error(`Gemini intent classification failed (${res.status}): ${message}`);
  }

  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned empty response for intent classification");

  // Parse JSON response
  const parsed = JSON.parse(text.trim());

  const level = validateLevel(parsed.level);
  const keywords = Array.isArray(parsed.keywords)
    ? parsed.keywords.map((k: any) => String(k).slice(0, 30)).slice(0, 10)
    : extractSimpleKeywords(query);
  const confidence = typeof parsed.confidence === "number"
    ? Math.max(0, Math.min(1, parsed.confidence))
    : 0.8;

  return { level, keywords, confidence };
}

/* ------------------------------------------------------------------ */
/*  Keyword-based fallback (lightweight, no API calls)                */
/* ------------------------------------------------------------------ */

function classifyWithKeywords(query: string): IntentClassification {
  const ql = query.toLowerCase();

  const hasFactual = includesAny(ql, [
    "base stat", "base stats", "hp", "attack", "defense", "speed",
    "sp. atk", "sp. def", "tipe", "type", "ability", "abilities",
    "move", "moves", "lemah", "weakness",
  ]);
  const hasCompare = includesAny(ql, [
    "bandingkan", "compare", "tertinggi", "terkuat", "top", "paling", "vs", "versus",
  ]);
  const hasVibe = includesAny(ql, [
    "vibes", "vibe", "mood", "cocok", "ninja", "gelap", "misterius", "wizard", "samurai", "cute", "keren",
  ]);
  const hasLore = includesAny(ql, [
    "lore", "sejarah", "ceritakan", "cerita", "kenapa", "asal-usul",
    "origin", "hubungan", "trivia", "myth", "legendary",
  ]);

  let level: IntentLevel = 1;
  let confidence = 0.55;

  if (hasLore) { level = 4; confidence = 0.75; }
  else if (hasVibe) { level = 3; confidence = 0.72; }
  else if (hasCompare) { level = 2; confidence = 0.70; }
  else if (hasFactual) { level = 1; confidence = 0.80; }
  else { level = 3; confidence = 0.50; }

  return { level, keywords: extractSimpleKeywords(query), confidence };
}

/* ------------------------------------------------------------------ */
/*  Utilities                                                         */
/* ------------------------------------------------------------------ */

function validateLevel(raw: unknown): IntentLevel {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n as IntentLevel;
  return 1;
}

function includesAny(queryLower: string, needles: string[]): boolean {
  return needles.some((n) => queryLower.includes(n));
}

function extractSimpleKeywords(query: string): string[] {
  const words = query
    .replace(/[^a-zA-Z0-9\s._-]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length > 1);

  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of words) {
    const key = w.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out.slice(0, 10);
}
