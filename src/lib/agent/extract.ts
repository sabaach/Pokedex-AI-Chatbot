import type { IntentLevel } from "./types";

/**
 * Common words (Indonesian & English) that start with a capital letter at the
 * beginning of a sentence but are NOT Pokemon names. Without this filter the
 * regex `[A-Z]…` captures them, causing PokeAPI 404s and wrong RAG filters.
 */
const STOPWORDS = new Set([
  // Indonesian question / command words
  "berapa", "apa", "siapa", "kenapa", "mengapa", "bagaimana", "dimana",
  "ceritakan", "jelaskan", "sebutkan", "bandingkan", "kasih", "carikan",
  "tampilkan", "tunjukkan", "cari", "tolong", "bisa", "boleh", "mana",
  "apakah", "kapan", "dari", "untuk", "dengan", "yang", "dan", "atau",
  "adalah", "ini", "itu", "saya", "aku", "kamu", "dia",
  // English question / command words
  "the", "what", "who", "why", "how", "where", "when", "tell", "show",
  "give", "compare", "list", "find", "which", "does", "can", "is", "are",
  "do", "has", "have", "get", "about", "between", "most", "best", "top",
  // Pokemon-domain generic terms (not names)
  "pokemon", "tipe", "type", "stats", "base", "moves", "move",
  "ability", "abilities", "evolution", "evolusi", "attack", "defense",
  "speed", "special", "legendary", "mythical", "starter", "region",
  "generation", "gen", "fakta", "lore", "trivia", "cerita", "sejarah",
]);

export function extractPokemonCandidates(query: string): string[] {
  const m = query.match(/\b[A-Z][a-zA-Z0-9._-]*\b/g);
  if (!m) return [];

  // Handle "Mr. Mime" / "Mime Jr." as 2-word Pokemon names.
  const candidates: string[] = [];

  const mrMime = query.match(/Mr\.?\s+Mime/i);
  if (mrMime) candidates.push("Mr. Mime");

  const mimeJr = query.match(/Mime\s+Jr\.?/i);
  if (mimeJr) candidates.push("Mime Jr.");

  // Generic capitalization candidates (keeps stable order).
  for (const x of m) candidates.push(x);

  // Dedup stable — skip stopwords so common sentence-starting words
  // like "Berapa" or "Ceritakan" are not treated as Pokemon names.
  const seen = new Set<string>();
  const out: string[] = [];
  for (const c of candidates) {
    const key = c.toLowerCase();
    if (seen.has(key) || STOPWORDS.has(key)) continue;
    seen.add(key);
    out.push(c);
  }

  return out.slice(0, 5);
}

export function normalizePokemonForPokeAPI(name: string): string {
  const raw = name.trim();
  const lower = raw.toLowerCase();

  const specialMap: Record<string, string> = {
    "mr. mime": "mr-mime",
    "mr mime": "mr-mime",
    "mime jr.": "mime-jr",
    "mime jr": "mime-jr",
  };

  if (specialMap[lower]) return specialMap[lower];

  // PokeAPI uses lowercase, hyphens for spaces, and no punctuation in many names.
  // Example: "Mr. Mime" -> mr-mime (handled above), "Nidoran♀" is harder and may not be needed in Phase 1.
  const cleaned = raw
    .replace(/\./g, "")
    .replace(/\s+/g, "-")
    .replace(/_+/g, "-")
    .toLowerCase();

  return cleaned;
}

const TYPE_ID_MAP: Record<string, string> = {
  // Indonesia -> English ids for PokeAPI
  "api": "fire",
  "air": "water",
  "rumput": "grass",
  "listrik": "electric",
  "tanah": "ground",
  "batu": "rock",
  "psikis": "psychic",
  "hantu": "ghost",
  "naga": "dragon",
  "es": "ice",
  "serangga": "bug",
  "peri": "fairy",
  "petarung": "fighting",
  "gelap": "dark",
  "baja": "steel",
  "terbang": "flying",
  "normal": "normal",
  "poison": "poison",
  "fighting": "fighting",
  "flying": "flying",
  "bug": "bug",
  "ghost": "ghost",
  "dark": "dark",
  "dragon": "dragon",
  "steel": "steel",
  "fairy": "fairy",
  "electric": "electric",
  "water": "water",
  "grass": "grass",
  "fire": "fire",
  "ground": "ground",
  "rock": "rock",
  "psychic": "psychic",
  "ice": "ice",
};

export function extractTypeCandidate(query: string): string | null {
  const ql = query.toLowerCase();

  // Find the longest matching type phrase first (simple heuristic).
  const keys = Object.keys(TYPE_ID_MAP).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (!k) continue;
    if (ql.includes(k)) return TYPE_ID_MAP[k];
  }

  return null;
}

export function extractRequestedEntities(query: string): { pokemonNames: string[]; typeId: string | null } {
  const pokemonNames = extractPokemonCandidates(query);
  const typeId = extractTypeCandidate(query);
  return { pokemonNames, typeId };
}

export function maybeSelectPokemonFromCandidates(query: string, pokemonCandidates: string[], preferFirst = true): string | null {
  if (pokemonCandidates.length === 0) return null;

  // Prefer first candidate by default; Phase 1 keeps it simple.
  return preferFirst ? pokemonCandidates[0] : pokemonCandidates[pokemonCandidates.length - 1];
}

export function inferIntentRoutingLevel(intent: IntentLevel): "pokeapi" | "vector" | "hybrid" {
  // Level 1-2 -> PokeAPI, Level 3 -> hybrid (vector + pokeapi), Level 4 -> vector.
  if (intent === 1) return "pokeapi";
  if (intent === 2) return "pokeapi";
  if (intent === 3) return "hybrid";
  return "vector";
}

