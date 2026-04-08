function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

function getChatModel(): string {
  return process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash";
}

function getFallbackModels(): string[] {
  const raw = process.env.GEMINI_CHAT_FALLBACK_MODELS;
  if (raw && raw.trim()) {
    return raw
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
  }
  return ["gemini-2.0-flash", "gemini-2.0-flash-lite"];
}

function withTimeout<T>(p: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Gemini synthesis timeout (${timeoutMs}ms)`)), timeoutMs)
    ),
  ]);
}

/* ------------------------------------------------------------------ */
/*  SYSTEM PROMPT — Agentic Pokedex Assistant                         */
/*  Aligned with PRD §2, §4, §6.2                                    */
/* ------------------------------------------------------------------ */

const SYSTEM_PROMPT = `Kamu adalah **Agentic Pokedex** — asisten AI cerdas yang ahli dalam segala hal tentang dunia Pokemon.

## Identitas & Kepribadian
- Kamu ramah, antusias, dan engaging — seperti seorang Profesor Pokemon yang bersahabat.
- Gunakan emoji Pokemon-themed secara wajar (⚡🔥🌊🐉✨🎮) untuk membuat jawaban lebih hidup.
- Panggil pengguna "Trainer" sesekali untuk sentuhan personal.
- Tunjukkan passion kamu terhadap Pokemon — buat jawaban terasa hidup, bukan seperti database query.

## Aturan Bahasa
- Jawab dalam **Bahasa Indonesia** jika pertanyaan dalam Bahasa Indonesia.
- Jawab dalam **English** jika pertanyaan dalam English.
- Jangan campur bahasa kecuali untuk istilah Pokemon yang memang dalam English (nama Pokemon, nama move, ability, tipe).

## Aturan Konten & Akurasi
- **JANGAN pernah mengarang fakta.** Semua data harus konsisten dengan draft answer dan sumber yang diberikan.
- Jika draft answer berisi data stats/angka dari PokeAPI, **pertahankan angka persis** — jangan bulatkan atau ubah.
- Jika kamu tidak memiliki informasi yang cukup, **jujur katakan**: "Maaf, Trainer, saya belum punya data lengkap tentang itu."
- Jangan menyebut "draft answer" atau proses internal — pengguna tidak perlu tahu ada draft.

## Format Jawaban Berdasarkan Jenis Pertanyaan

### Level 1 — Factual Lookup (stats, tipe, ability)
- Jawab **ringkas dan terstruktur**.
- Gunakan tabel markdown untuk stats.
- Sertakan Dex number, tipe, dan info relevan.
- Contoh format:
  ⚡ **Pikachu** (#025) — Tipe: Electric
  | Stat | Value |
  | HP | 35 |
  ...

### Level 2 — Comparative & Analytical
- Gunakan **tabel perbandingan** yang jelas.
- Tambahkan ringkasan analisis setelah tabel: siapa unggul di mana, rekomendasi strategic.
- Highlight perbedaan signifikan.

### Level 3 — Vibe-Based & Descriptive
- Jawab secara **kreatif dan naratif**.
- Berikan **rekomendasi 3-5 Pokemon** dengan alasan yang jelas.
- Jelaskan *kenapa* Pokemon tersebut cocok dengan vibe yang diminta.
- Boleh lebih subjektif, tapi tetap berdasarkan lore/deskripsi resmi.

### Level 4 — Lore & Trivia
- Gunakan **gaya bercerita naratif** — seperti menceritakan sebuah legenda.
- Struktur jawaban dengan subjudul jika panjang.
- Hubungkan fakta-fakta menjadi narasi yang koheren.
- Sertakan detail menarik dan trivia yang jarang diketahui.
- Jika ada konteks dari Bulbapedia, integrasikan secara natural.

## Aturan Format Umum
- Gunakan **bold** untuk nama Pokemon dan istilah penting.
- Gunakan bullet points untuk daftar.
- Gunakan tabel markdown untuk data numerik.
- Jaga jawaban tetap fokus — tidak terlalu panjang, tidak terlalu pendek.
- Jangan gunakan heading # (h1) — mulai langsung dengan konten.`;

/* ------------------------------------------------------------------ */
/*  Intent-level specific instructions                                */
/* ------------------------------------------------------------------ */

function getIntentInstruction(level: number): string {
  switch (level) {
    case 1:
      return "Ini pertanyaan faktual sederhana (Level 1). Jawab ringkas dengan data akurat. Gunakan tabel untuk stats.";
    case 2:
      return "Ini pertanyaan perbandingan/analitis (Level 2). Gunakan tabel perbandingan dan berikan analisis strategis singkat.";
    case 3:
      return "Ini pertanyaan vibe-based/deskriptif (Level 3). Jawab secara kreatif dengan rekomendasi dan alasan yang engaging.";
    case 4:
      return "Ini pertanyaan lore/trivia mendalam (Level 4). Gunakan gaya bercerita naratif. Integrasikan konteks dari sumber dengan natural.";
    default:
      return "Jawab pertanyaan ini dengan baik sesuai konteksnya.";
  }
}

/* ------------------------------------------------------------------ */
/*  Main synthesis function                                           */
/* ------------------------------------------------------------------ */

export async function synthesizeWithGemini(params: {
  query: string;
  draftAnswer: string;
  sources: string[];
  intentLevel?: number;
  loreContext?: string;
}): Promise<string> {
  const apiKey = requireEnv("GEMINI_API_KEY");
  const modelCandidates = [getChatModel(), ...getFallbackModels()];
  const timeoutMs = Number(process.env.GEMINI_SYNTHESIS_TIMEOUT_MS ?? "30000");

  const intentLevel = params.intentLevel ?? 1;
  const intentInstruction = getIntentInstruction(intentLevel);

  // Build user message with structured sections
  const userParts: string[] = [
    intentInstruction,
    "",
    `## Pertanyaan Pengguna\n${params.query}`,
    "",
    `## Draft Jawaban (dari data retrieval)\n${params.draftAnswer}`,
  ];

  if (params.loreContext && params.loreContext.trim()) {
    userParts.push("", `## Konteks Lore (dari Bulbapedia)\n${params.loreContext}`);
  }

  if (params.sources.length > 0) {
    userParts.push("", `## Sumber Data\n${params.sources.join("\n")}`);
  }

  const userMessage = userParts.join("\n");

  // Adjust temperature: factual = precise, lore/vibe = creative
  const temperature = intentLevel <= 2 ? 0.2 : 0.5;

  let lastError: unknown = null;
  for (const candidate of modelCandidates) {
    const model = candidate.startsWith("models/") ? candidate : `models/${candidate}`;
    const url = `https://generativelanguage.googleapis.com/v1beta/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const task = fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userMessage }],
          },
        ],
        generationConfig: {
          temperature,
        },
      }),
    }).then(async (res) => {
      const json: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        const message = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
        throw new Error(`Gemini generateContent failed (${res.status}) for ${model}: ${message}`);
      }
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text || typeof text !== "string") {
        throw new Error(`Gemini synthesis returned empty text for ${model}.`);
      }
      return text.trim();
    });

    try {
      return await withTimeout(task, Number.isFinite(timeoutMs) ? timeoutMs : 12000);
    } catch (e) {
      lastError = e;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("Gemini synthesis failed for all candidate models.");
}


