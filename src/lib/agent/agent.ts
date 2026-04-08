import type { AgentResponse, ReasoningTrace, TraceStep } from "./types";
import { classifyIntent } from "./intent";
import { extractPokemonCandidates, normalizePokemonForPokeAPI } from "./extract";
import {
  formatPokemonAbilities,
  formatPokemonBaseStats,
  formatPokemonCompare,
  formatPokemonMoves,
  formatPokemonTypesOnly,
  getPokemonData,
  type PokemonData,
} from "./pokeapi";
import { searchPokemonLore } from "./lore";
import type { LoreChunk } from "./lore";
import { inferIntentRoutingLevel } from "./extract";
import { synthesizeWithGemini } from "@/lib/llm/gemini";

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function nowMs(): number {
  return Date.now();
}

function durationMs(startMs: number): number {
  return Math.max(0, Date.now() - startMs);
}

function toSentenceSnippet(text: string, maxChars: number): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return "";

  // Prefer sentence-ish cut.
  const sentenceEnd = cleaned.search(/[.!?]\s/);
  const raw = sentenceEnd > 0 ? cleaned.slice(0, sentenceEnd + 1) : cleaned.slice(0, 240);
  const clipped = raw.length > maxChars ? raw.slice(0, maxChars).trimEnd() + "…" : raw;
  return clipped;
}

function pushStep(steps: TraceStep[], step: TraceStep) {
  steps.push(step);
}

function makeStep(partial: Omit<TraceStep, "id">): TraceStep {
  return { id: `${partial.title}:${Math.random().toString(16).slice(2)}`, ...partial };
}

function parseWantsTypeOnly(queryLower: string): boolean {
  return queryLower.includes("tipe") || queryLower.includes("type");
}

function parseWantsAbilitiesOnly(queryLower: string): boolean {
  return queryLower.includes("ability") || queryLower.includes("abilities") || queryLower.includes("ability") || queryLower.includes("kemampuan");
}

function parseWantsMovesOnly(queryLower: string): boolean {
  return queryLower.includes("move") || queryLower.includes("moves") || queryLower.includes("move-set") || queryLower.includes("gerak");
}

function parseWantsCompare(queryLower: string): boolean {
  return queryLower.includes("bandingkan") || queryLower.includes("compare") || queryLower.includes("vs") || queryLower.includes("versus");
}

function dedupStable<T>(arr: T[], keyFn: (x: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const x of arr) {
    const k = keyFn(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  return out;
}

function groupTopChunkByPokemon(chunks: LoreChunk[], limitPokemon: number): Array<{ pokemon: string; chunk: LoreChunk }> {
  const bestByPokemon = new Map<string, LoreChunk>();
  for (const c of chunks) {
    const key = c.pokemon_name.toLowerCase();
    const existing = bestByPokemon.get(key);
    if (!existing || c.similarity > existing.similarity) bestByPokemon.set(key, c);
  }
  const sorted = Array.from(bestByPokemon.entries())
    .map(([, v]) => v)
    .sort((a, b) => b.similarity - a.similarity);

  const sliced = sorted.slice(0, limitPokemon);
  return sliced.map((c) => ({ pokemon: c.pokemon_name, chunk: c }));
}

export async function handleAgentQuery(params: { query: string }): Promise<AgentResponse> {
  const totalStartedAt = nowMs();
  const query = params.query.trim();
  const queryLower = query.toLowerCase();

  const intentStartedAt = nowMs();
  const intent = await classifyIntent(query);
  const intentDurationMs = durationMs(intentStartedAt);

  const steps: TraceStep[] = [];
  const sources: string[] = [];
  let apiCalls = 0;
  let ragChunks = 0;

  // Step 1: Intent classification (Gemini 2.5 Flash)
  pushStep(
    steps,
    makeStep({
      title: "Intent Classification (Gemini)",
      status: "success",
      durationMs: intentDurationMs,
      logs: [
        { label: "Level", value: String(intent.level) },
        { label: "Keywords", value: intent.keywords.join(", ") || "-" },
        { label: "Confidence", value: `${Math.round(intent.confidence * 100)}%` },
        { label: "Model", value: process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash" },
      ],
      details: { keywords: intent.keywords, level: intent.level },
    })
  );

  const routing = inferIntentRoutingLevel(intent.level);

  let responseText = "";
  let confidence = intent.confidence;

  // === Semantic search (vector DB) ===
  const needsVector = routing === "vector" || routing === "hybrid";
  let retrievedChunks: LoreChunk[] = [];

  if (needsVector) {
    const semanticStartedAt = nowMs();
    try {
      const pokemonCandidates = extractPokemonCandidates(query).map(normalizePokemonForPokeAPI);
      const filterPokemonName = pokemonCandidates.length ? pokemonCandidates[0] : null;

      const searchResult = await searchPokemonLore({ query, filterPokemonName });
      retrievedChunks = searchResult.chunks;
      ragChunks = retrievedChunks.length;

      const top = retrievedChunks[0];
      confidence = clamp01(0.5 * intent.confidence + 0.5 * (top?.similarity ?? 0));

      const step: TraceStep = makeStep({
        title: "Semantic Search (Supabase pgvector)",
        status: "success",
        durationMs: durationMs(semanticStartedAt),
        logs: [
          { label: "Vector query", value: query },
          { label: "RAG chunks", value: String(retrievedChunks.length) },
          { label: "Top similarity", value: top ? top.similarity.toFixed(3) : "-" },
        ],
        details: {
          match_threshold: process.env.VECTOR_MATCH_THRESHOLD ?? "0.7",
          match_count: process.env.VECTOR_MATCH_COUNT ?? "8",
          filter_pokemon_name: filterPokemonName,
          embeddingDim: searchResult.embeddingDim,
        },
      });

      pushStep(steps, step);

      // Collect source URLs (top unique)
      const sourceUrls = dedupStable(
        retrievedChunks
          .map((c) => (c.source_url ? String(c.source_url) : null))
          .filter((x): x is string => Boolean(x)),
        (x) => x
      ).slice(0, 4);
      sources.push(...sourceUrls);
    } catch (e: any) {
      pushStep(
        steps,
        makeStep({
          title: "Semantic Search (Supabase pgvector)",
          status: "failed",
          durationMs: durationMs(semanticStartedAt),
          logs: [
            { label: "Error", value: String(e?.message ?? e ?? "Unknown error") },
            { label: "Fallback", value: "Teks deterministik tanpa RAG" },
          ],
        })
      );
    }
  } else {
    pushStep(
      steps,
      makeStep({
        title: "Semantic Search (Supabase pgvector)",
        status: "skipped",
        logs: [{ label: "Decision", value: "Not needed for this intent level" }],
      })
    );
  }

  // === PokeAPI enrichment / factual ===
  const needsPokeApi = routing === "pokeapi" || routing === "hybrid";
  const pokemonCandidates = extractPokemonCandidates(query).map(normalizePokemonForPokeAPI).filter(Boolean);

  if (needsPokeApi) {
    const pokeStartedAt = nowMs();
    try {
      const wantsCompare = parseWantsCompare(queryLower);
      const wantTypesOnly = parseWantsTypeOnly(queryLower);
      const wantAbilitiesOnly = parseWantsAbilitiesOnly(queryLower);
      const wantMovesOnly = parseWantsMovesOnly(queryLower);
      const pokemonList = wantsCompare ? pokemonCandidates : pokemonCandidates.slice(0, 1);

      if (pokemonList.length === 0) {
        if (routing === "hybrid" && retrievedChunks.length > 0) {
          // For vibe/lore-ish hybrid queries without explicit Pokemon names,
          // use vector results directly and skip API enrichment.
          const topForRecommend = groupTopChunkByPokemon(retrievedChunks, 5);
          const lines: string[] = [];
          lines.push("Berikut rekomendasi Pokemon berdasarkan konteks pertanyaan Anda:");
          for (const item of topForRecommend) {
            const reason = toSentenceSnippet(item.chunk.content, 220);
            lines.push(`- ${item.pokemon}`);
            if (reason) lines.push(`  Alasan (dari Bulbapedia): ${reason}`);
          }
          responseText = lines.join("\n");

          pushStep(
            steps,
            makeStep({
              title: "PokeAPI Call(s)",
              status: "skipped",
              durationMs: durationMs(pokeStartedAt),
              logs: [
                { label: "Decision", value: "No explicit Pokemon entity in query" },
                { label: "Fallback", value: "Use semantic retrieval results without API enrichment" },
              ],
            })
          );
        } else {
          pushStep(
            steps,
            makeStep({
              title: "PokeAPI Call(s)",
              status: "failed",
              durationMs: durationMs(pokeStartedAt),
              logs: [{ label: "Error", value: "Tidak menemukan nama Pokemon di prompt." }],
            })
          );
        }
      } else {
        const pokemonByName: Record<string, PokemonData> = {};

        const apiLogs: Array<{ label: string; value: string }> = [];

        for (const p of pokemonList) {
          const started = nowMs();
          const result = await getPokemonData(p);
          apiCalls += 1;
          const latency = durationMs(started);
          pokemonByName[p] = result.data;

          apiLogs.push({
            label: `GET /pokemon/${p}`,
            value: `✅ Status: ${result.status} | Cache: ${result.cacheHit ? "HIT" : "MISS"} | ⏱️ ${result.durationMs || latency}ms`,
          });
          sources.push(`pokeapi/pokemon/${p}`);
        }

        // Compose response
        if (routing === "pokeapi" && wantsCompare) {
          responseText = formatPokemonCompare(pokemonByName);
        } else if (routing === "pokeapi") {
          const first = pokemonList[0];
          const data = pokemonByName[first];
          if (!data) throw new Error("Missing Pokemon data.");

          if (wantTypesOnly) responseText = formatPokemonTypesOnly(data);
          else if (wantAbilitiesOnly) responseText = formatPokemonAbilities(data);
          else if (wantMovesOnly) responseText = formatPokemonMoves(data);
          else responseText = formatPokemonBaseStats(data);
        } else {
          // Hybrid: Semantic Search + API enrichment for recommendations.
          // If RAG failed or returned nothing, still provide a simple pokeapi response.
          if (retrievedChunks.length === 0) {
            const first = pokemonList[0];
            const data = pokemonByName[first];
            responseText = data ? formatPokemonTypesOnly(data) : "Maaf, saya tidak bisa menemukan rekomendasi.";
          } else {
            const topForRecommend = groupTopChunkByPokemon(retrievedChunks, 5);
            const uniquePokemon = dedupStable(topForRecommend.map((x) => x.pokemon), (x) => x.toLowerCase());

            // Ensure we have PokeAPI data for these candidates (may exceed initial extraction).
            const enriched: Record<string, PokemonData> = { ...pokemonByName };
            for (const p of uniquePokemon) {
              const normalized = normalizePokemonForPokeAPI(p);
              if (enriched[normalized]) continue;
              const started = nowMs();
              const result = await getPokemonData(normalized);
              apiCalls += 1;
              enriched[normalized] = result.data;
              apiLogs.push({
                label: `GET /pokemon/${normalized}`,
                value: `✅ Status: ${result.status} | Cache: ${result.cacheHit ? "HIT" : "MISS"} | ⏱️ ${result.durationMs || durationMs(started)}ms`,
              });
              sources.push(`pokeapi/pokemon/${normalized}`);
            }

            const lines: string[] = [];
            lines.push("Berikut rekomendasi Pokemon berdasarkan konteks pertanyaan Anda:");

            for (const item of topForRecommend) {
              const norm = normalizePokemonForPokeAPI(item.pokemon);
              const data = enriched[norm];
              const reason = toSentenceSnippet(item.chunk.content, 200);
              const header = data ? `${data.name} (${data.types.join("/") || "-"})` : item.pokemon;

              lines.push(`- ${header}`);
              if (reason) lines.push(`  Alasan (dari Bulbapedia): ${reason}`);
            }

            responseText = lines.join("\n");
          }
        }

        pushStep(
          steps,
          makeStep({
            title: "PokeAPI Call(s)",
            status: "success",
            durationMs: durationMs(pokeStartedAt),
            logs: apiLogs.length ? apiLogs : [{ label: "Note", value: "Tidak ada call PokeAPI yang diperlukan." }],
            details: { apiCalls },
          })
        );
      }
    } catch (e: any) {
      pushStep(
        steps,
        makeStep({
          title: "PokeAPI Call(s)",
          status: "failed",
          durationMs: durationMs(pokeStartedAt),
          logs: [{ label: "Error", value: String(e?.message ?? e ?? "Unknown error") }],
        })
      );
    }
  } else {
    pushStep(
      steps,
      makeStep({
        title: "PokeAPI Call(s)",
        status: "skipped",
        logs: [{ label: "Decision", value: "Not needed for this intent level" }],
      })
    );
  }

  // === Format / Synthesis step (templating) ===
  const formatStartedAt = nowMs();
  const formatTemplate =
    routing === "pokeapi"
      ? parseWantsCompare(queryLower)
        ? "compare_card"
        : parseWantsTypeOnly(queryLower)
          ? "type_card"
          : parseWantsAbilitiesOnly(queryLower)
            ? "ability_card"
            : parseWantsMovesOnly(queryLower)
              ? "moves_card"
              : "stat_card"
      : routing === "hybrid"
        ? "recommendation_card"
        : "lore_narrative";

  if (!responseText) {
    // Fallback message
    responseText =
      routing === "vector"
        ? "Maaf, saya belum memiliki data lore yang relevan untuk pertanyaan ini."
        : "Maaf, saya belum bisa memproses pertanyaan ini tanpa data yang diperlukan.";
    confidence = clamp01(0.2 * intent.confidence);
  }

  // === LLM synthesis (Gemini 2.5 Flash) ===
  const synthesisEnabled = (process.env.ENABLE_LLM_SYNTHESIS ?? "true") === "true";
  if (synthesisEnabled) {
    const synthStartedAt = nowMs();
    try {
      const llmText = await synthesizeWithGemini({
        query,
        draftAnswer: responseText,
        sources,
        intentLevel: intent.level,
        loreContext: retrievedChunks.map((c) => c.content).join("\n\n---\n\n"),
      });
      if (llmText) responseText = llmText;
      pushStep(
        steps,
        makeStep({
          title: "LLM Synthesis (Gemini)",
          status: "success",
          durationMs: durationMs(synthStartedAt),
          logs: [
            { label: "Model", value: process.env.GEMINI_CHAT_MODEL ?? "gemini-2.5-flash" },
            { label: "Mode", value: "rewrite_draft_answer" },
          ],
        })
      );
    } catch (e: any) {
      pushStep(
        steps,
        makeStep({
          title: "LLM Synthesis (Gemini)",
          status: "failed",
          durationMs: durationMs(synthStartedAt),
          logs: [
            { label: "Error", value: String(e?.message ?? e ?? "Unknown error") },
            { label: "Fallback", value: "Use deterministic draft answer" },
          ],
        })
      );
    }
  } else {
    pushStep(
      steps,
      makeStep({
        title: "LLM Synthesis (Gemini)",
        status: "skipped",
        logs: [{ label: "Decision", value: "ENABLE_LLM_SYNTHESIS=false" }],
      })
    );
  }

  pushStep(
    steps,
    makeStep({
      title: "Format & Response",
      status: "success",
      durationMs: durationMs(formatStartedAt),
      logs: [
        { label: "Template", value: formatTemplate },
        { label: "Confidence", value: `${Math.round(confidence * 100)}%` },
      ],
    })
  );

  const totalMs = durationMs(totalStartedAt);

  // Convert sources to structured list with snippet previews for UI.
  // We use retrieved chunks to generate snippet previews (top 3).
  const sourcesStructured: string[] = dedupStable(sources, (s) => s);
  const agentSources: { label: string; url?: string; snippet?: string }[] = [];
  if (retrievedChunks.length) {
    const seen = new Set<string>();
    const top = retrievedChunks
      .slice(0, 6)
      .filter((c) => Boolean(c.source_url))
      .sort((a, b) => b.similarity - a.similarity);
    for (const c of top) {
      const url = c.source_url ? String(c.source_url) : "";
      const key = url.toLowerCase();
      if (!url || seen.has(key)) continue;
      seen.add(key);
      agentSources.push({
        label: c.pokemon_name ? `bulbapedia/${c.pokemon_name}` : "bulbapedia",
        url,
        snippet: toSentenceSnippet(c.content, 160),
      });
      if (agentSources.length >= 4) break;
    }
  }

  // Add PokeAPI sources (no snippet)
  for (const s of sourcesStructured) {
    if (s.startsWith("pokeapi/")) {
      agentSources.push({ label: s });
    }
  }

  // Remove duplicates by label+url
  const uniqueSources = dedupStable(agentSources, (x) => `${x.label}|${x.url ?? ""}`);

  const reasoningTrace: ReasoningTrace = {
    query,
    intent,
    steps,
    summary: {
      totalMs,
      apiCalls,
      ragChunks,
      confidence,
      sources: sourcesStructured.slice(0, 6),
    },
  };

  return { text: responseText, sources: uniqueSources, reasoningTrace };
}

