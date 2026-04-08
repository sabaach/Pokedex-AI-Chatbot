import { getCache, setCache } from "@/lib/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { embedText } from "@/lib/embeddings/gemini";

export type LoreChunk = {
  id: string;
  pokemon_name: string;
  source_url?: string | null;
  content: string;
  similarity: number;
};

function envFloat(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
}

const DEFAULT_MATCH_THRESHOLD = 0.7;
const DEFAULT_MATCH_COUNT = 8;
const DEFAULT_EMBED_CACHE_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export async function searchPokemonLore(params: {
  query: string;
  filterPokemonName?: string | null;
}): Promise<{
  chunks: LoreChunk[];
  embeddingDim: number;
  durationMs: number;
}> {
  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    throw new Error("Supabase is not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).");
  }

  const ttlMs = envInt("EMBEDDING_CACHE_TTL_MS", DEFAULT_EMBED_CACHE_TTL_MS);
  const embedCacheKey = `embed:${params.query}`;

  const cached = getCache<number[] | null>(embedCacheKey);
  let embedding: number[];
  if (cached) {
    embedding = cached;
  } else {
    embedding = await embedText(params.query);
    setCache(embedCacheKey, embedding, ttlMs);
  }

  const matchThreshold = envFloat("VECTOR_MATCH_THRESHOLD", DEFAULT_MATCH_THRESHOLD);
  const matchCount = envInt("VECTOR_MATCH_COUNT", DEFAULT_MATCH_COUNT);

  const startedAt = Date.now();
  const rpcResult: any = await supabase.rpc("match_documents", {
    query_embedding: embedding,
    match_threshold: matchThreshold,
    match_count: matchCount,
    filter_pokemon_name: params.filterPokemonName ?? null,
  });
  const durationMs = Date.now() - startedAt;

  if (rpcResult?.error) {
    throw new Error(`Supabase RPC error: ${rpcResult.error.message ?? "Unknown RPC error"}`);
  }

  const rows = Array.isArray(rpcResult?.data) ? rpcResult.data : [];
  const chunks: LoreChunk[] = rows.map((r: any) => ({
    id: String(r.id),
    pokemon_name: String(r.pokemon_name),
    source_url: r.source_url ? String(r.source_url) : null,
    content: String(r.content ?? ""),
    similarity: typeof r.similarity === "number" ? r.similarity : Number(r.similarity),
  }));

  return { chunks, embeddingDim: embedding.length, durationMs };
}

