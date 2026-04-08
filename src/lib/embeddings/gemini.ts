function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

async function embedViaRestV1Beta(params: {
  apiKey: string;
  model: string;
  text: string;
}): Promise<number[]> {
  const model = params.model.startsWith("models/") ? params.model : `models/${params.model}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/${model}:embedContent?key=${encodeURIComponent(
    params.apiKey
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      content: {
        parts: [{ text: params.text }],
      },
    }),
  });

  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
    throw new Error(`Gemini embedContent failed (${res.status}): ${message}`);
  }

  const values = json?.embedding?.values;
  if (!Array.isArray(values) || !values.every((x: any) => typeof x === "number")) {
    throw new Error("Failed to extract embedding.values from Gemini REST response.");
  }
  return values;
}

let cachedResolvedModel: string | null = null;

async function listModelsV1Beta(apiKey: string): Promise<any[]> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: "GET" });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
    throw new Error(`Gemini ListModels failed (${res.status}): ${message}`);
  }
  return json?.models ?? [];
}

async function resolveEmbeddingModel(apiKey: string, requested: string): Promise<string> {
  if (cachedResolvedModel) return cachedResolvedModel;

  if (!requested || requested === "auto") {
    const models = await listModelsV1Beta(apiKey);
    const embedCapable = models.filter((m: any) => {
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      return methods.includes("embedContent") || methods.includes("embedText");
    });
    if (!embedCapable.length) {
      throw new Error("No embedding-capable Gemini models found for this API key.");
    }
    const picked = String(embedCapable[0]?.name ?? "");
    if (!picked) throw new Error("ListModels returned an embedding-capable model without a name.");
    cachedResolvedModel = picked; // "models/..."
    return picked;
  }

  cachedResolvedModel = requested;
  return cachedResolvedModel;
}

/**
 * Embed a single text with Gemini embedding model.
 * Note: library response shape can differ between versions, so we defensively parse.
 */
export async function embedText(text: string): Promise<number[]> {
  const apiKey = requireEnv("GEMINI_API_KEY");
  const requested = process.env.GEMINI_EMBEDDING_MODEL ?? "auto";
  const embeddingModel = await resolveEmbeddingModel(apiKey, requested);

  const values = await embedViaRestV1Beta({ apiKey, model: embeddingModel, text });

  const expectedDimRaw = process.env.EMBEDDING_DIM;
  if (expectedDimRaw) {
    const expected = Number(expectedDimRaw);
    if (Number.isFinite(expected) && expected > 0 && values.length !== expected) {
      throw new Error(`Embedding dim mismatch: expected=${expected}, got=${values.length}`);
    }
  }

  return values;
}

