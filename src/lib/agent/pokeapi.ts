import { getCache, setCache } from "@/lib/cache";

type PokemonStatKey = "hp" | "attack" | "defense" | "special-attack" | "special-defense" | "speed";

export type PokemonData = {
  id: number;
  name: string;
  types: string[];
  stats: Record<PokemonStatKey, number>;
  abilities: string[];
  moves: string[];
};

const DEFAULT_CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

function envInt(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizePokemonNameForUrl(pokemonName: string): string {
  // PokeAPI accepts lowercase with hyphens.
  return pokemonName.trim().toLowerCase();
}

async function fetchPokemonRaw(pokemonName: string): Promise<unknown> {
  const baseUrl = "https://pokeapi.co/api/v2";
  const url = `${baseUrl}/pokemon/${normalizePokemonNameForUrl(pokemonName)}`;

  const res = await fetch(url, {
    method: "GET",
    headers: {
      "accept": "application/json",
    },
    // Disable caching at edge to keep trace simple; we handle caching ourselves.
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`PokeAPI error ${res.status}: ${text.slice(0, 200)}`);
  }

  return res.json();
}

export async function getPokemonData(
  pokemonName: string
): Promise<{ data: PokemonData; cacheHit: boolean; status: number; durationMs: number }> {
  const ttlMs = envInt("POKEAPI_CACHE_TTL_MS", DEFAULT_CACHE_TTL_MS);
  const cacheKey = `pokeapi:pokemon:${normalizePokemonNameForUrl(pokemonName)}`;

  const cached = getCache<{ data: PokemonData }>(cacheKey);
  if (cached) {
    return { data: cached.data, cacheHit: true, status: 200, durationMs: 0 };
  }

  const startedAt = Date.now();
  const raw: any = await fetchPokemonRaw(pokemonName);
  const durationMs = Date.now() - startedAt;

  const stats: Record<PokemonStatKey, number> = {
    hp: 0,
    attack: 0,
    defense: 0,
    "special-attack": 0,
    "special-defense": 0,
    speed: 0,
  };

  for (const s of raw.stats as Array<any>) {
    const k = s.stat?.name as PokemonStatKey;
    if (k && typeof s.base_stat === "number") stats[k] = s.base_stat;
  }

  const data: PokemonData = {
    id: raw.id,
    name: raw.name,
    types: (raw.types as Array<any>).map((t) => t.type?.name).filter((x) => typeof x === "string"),
    stats,
    abilities: (raw.abilities as Array<any>).map((a) => a.ability?.name).filter((x) => typeof x === "string"),
    moves: (raw.moves as Array<any>).map((m) => m.move?.name).filter((x) => typeof x === "string"),
  };

  setCache(cacheKey, { data }, ttlMs);

  return { data, cacheHit: false, status: 200, durationMs };
}

export function formatPokemonBaseStats(data: PokemonData): string {
  const dexId = String(data.id).padStart(3, "0");
  const header = `${data.name} (#${dexId})`;
  const types = data.types.length ? data.types.join(", ") : "-";

  const rows: Array<[string, number]> = [
    ["HP", data.stats.hp],
    ["Attack", data.stats.attack],
    ["Defense", data.stats.defense],
    ["Sp. Atk", data.stats["special-attack"]],
    ["Sp. Def", data.stats["special-defense"]],
    ["Speed", data.stats.speed],
  ];

  const col1W = Math.max("Stat".length, ...rows.map((r) => r[0].length));
  const col2W = Math.max("Value".length, ...rows.map((r) => String(r[1]).length));

  const top = `+${"-".repeat(col1W + 2)}+${"-".repeat(col2W + 2)}+`;
  const mid = `| ${"Stat".padEnd(col1W)} | ${"Value".padEnd(col2W)} |`;

  const body = rows
    .map(([label, value]) => {
      return `| ${label.padEnd(col1W)} | ${String(value).padEnd(col2W)} |`;
    })
    .join("\n");

  return [
    header,
    `Type: ${types}`,
    "",
    top,
    mid,
    top,
    body,
    top,
  ].join("\n");
}

export function formatPokemonTypesOnly(data: PokemonData): string {
  const dexId = String(data.id).padStart(3, "0");
  const header = `${data.name} (#${dexId})`;
  return `${header}\nType: ${data.types.length ? data.types.join(", ") : "-"}`;
}

export function formatPokemonAbilities(data: PokemonData): string {
  const dexId = String(data.id).padStart(3, "0");
  const header = `${data.name} (#${dexId})`;
  const abilities = data.abilities.length ? data.abilities.slice(0, 6).join(", ") : "-";
  return `${header}\nAbilities: ${abilities}`;
}

export function formatPokemonMoves(data: PokemonData): string {
  const dexId = String(data.id).padStart(3, "0");
  const header = `${data.name} (#${dexId})`;
  const moves = data.moves.length ? data.moves.slice(0, 12).join(", ") : "-";
  return `${header}\nMoves (sample): ${moves}`;
}

export function formatPokemonCompare(pokemonByName: Record<string, PokemonData>): string {
  const names = Object.keys(pokemonByName);
  if (names.length === 0) return "Saya belum menemukan Pokemon untuk dibandingkan.";

  const cols = ["Pokemon", "HP", "Atk", "Def", "Sp.Atk", "Sp.Def", "Speed"];
  const colWidths = cols.map((c) => c.length);

  const rows = names.map((n) => {
    const d = pokemonByName[n];
    return [
      d.name,
      String(d.stats.hp),
      String(d.stats.attack),
      String(d.stats.defense),
      String(d.stats["special-attack"]),
      String(d.stats["special-defense"]),
      String(d.stats.speed),
    ];
  });

  for (let i = 0; i < cols.length; i++) {
    colWidths[i] = Math.max(colWidths[i], ...rows.map((r) => r[i].length));
  }

  const sep = `+${colWidths.map((w) => "-".repeat(w + 2)).join("+")}+`;
  const header = `| ${cols.map((c, i) => c.padEnd(colWidths[i])).join(" | ")} |`;
  const body = rows.map((r) => `| ${r.map((v, i) => v.padEnd(colWidths[i])).join(" | ")} |`).join("\n");

  return [
    `Compare base stats (${names.length} Pokemon)`,
    sep,
    header,
    sep,
    body,
    sep,
  ].join("\n");
}

