import "dotenv/config";
import { load } from "cheerio";
import { createClient } from "@supabase/supabase-js";

function env(name, fallback = undefined) {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v;
}

function envInt(name, fallback) {
  const v = env(name);
  if (v === undefined) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function normalizeSpace(s) {
  return String(s || "")
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitIntoChunks(paragraphs, maxChars) {
  const chunks = [];
  let current = [];
  let currentLen = 0;

  for (const p of paragraphs) {
    const text = normalizeSpace(p);
    if (!text) continue;

    if (currentLen + text.length + 2 > maxChars && current.length) {
      chunks.push(current.join("\n\n"));
      current = [text];
      currentLen = text.length;
      continue;
    }

    current.push(text);
    currentLen += text.length + 2;
  }

  if (current.length) {
    chunks.push(current.join("\n\n"));
  }

  // Filter too-small chunks.
  return chunks.filter((c) => c.length >= Math.floor(maxChars * 0.35));
}

function titleCaseWords(s) {
  return s
    .replace(/_/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("_");
}

function pokemonToBulbapediaTitle(pokemonName) {
  // Best-effort conversion; script also falls back to Special:Search.
  const lower = pokemonName.toLowerCase();
  const special = {
    "mr-mime": "Mr._Mime",
    "mime-jr": "Mime_Jr.",
  };
  if (special[lower]) return special[lower];
  // Bulbapedia generally uses underscores for spaces in URLs.
  const pretty = pokemonName.replace(/-/g, " ");
  return titleCaseWords(pretty);
}

async function fetchPokemonList(limit) {
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${limit}`);
  if (!res.ok) throw new Error(`PokeAPI list error: ${res.status}`);
  const json = await res.json();
  return (json.results || []).map((x) => x.name);
}

const FALLBACK_POKEMON = [
  // Curated list of popular Pokemon (used when PokeAPI is unreachable).
  "bulbasaur","ivysaur","venusaur","charmander","charmeleon","charizard","squirtle","wartortle","blastoise",
  "pikachu","raichu","sandshrew","clefairy","vulpix","jigglypuff","zubat","oddish","psyduck","growlithe",
  "poliwag","abra","machop","geodude","ponyta","slowpoke","magnemite","gastly","gengar","onix","krabby",
  "voltorb","cubone","hitmonlee","hitmonchan","lickitung","rhyhorn","chansey","tangela","kangaskhan",
  "staryu","scyther","pinsir","gyarados","lapras","eevee","vaporeon","jolteon","flareon","porygon",
  "snorlax","dratini","dragonair","dragonite","mewtwo","mew",
  "chikorita","cyndaquil","totodile","togepi","mareep","espeon","umbreon","slowking","steelix","scizor",
  "heracross","tyranitar","lugia","ho-oh","celebi",
  "treecko","torchic","mudkip","ralts","gardevoir","sableye","aron","swablu","metagross","rayquaza",
  "jirachi","deoxys",
  "turtwig","chimchar","piplup","lucario","garchomp","dialga","palkia","giratina","darkrai","arceus",
  "snivy","tepig","oshawott","zorua","zoroark","reshiram","zekrom","kyurem",
  "chespin","fennekin","froakie","greninja","aegislash","xerneas","yveltal","zygarde",
  "rowlet","litten","popplio","mimikyu","solgaleo","lunala","necrozma",
  "grookey","scorbunny","sobble","dragapult","zacian","zamazenta","eternatus",
];

async function getPokemonNames(limit) {
  const usePokeApiList = env("USE_POKEAPI_LIST", "true") === "true";
  if (!usePokeApiList) {
    return FALLBACK_POKEMON.slice(0, limit);
  }

  try {
    return await fetchPokemonList(limit);
  } catch (e) {
    console.warn(`- Warning: PokeAPI list fetch failed. Using fallback list. (${e?.message ?? e})`);
    return FALLBACK_POKEMON.slice(0, limit);
  }
}

async function findBulbapediaPageUrl(pokemonName) {
  const directTitle = pokemonToBulbapediaTitle(pokemonName);
  const direct = `https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(directTitle)}`;

  // Try direct URL first.
  try {
    const r = await fetch(direct);
    if (r.ok) return direct;
  } catch {
    // ignore
  }

  // Fallback to Bulbapedia Special:Search
  const searchUrl = `https://bulbapedia.bulbagarden.net/wiki/Special:Search?search=${encodeURIComponent(
    pokemonName
  )}`;
  const res = await fetch(searchUrl);
  if (!res.ok) throw new Error(`Bulbapedia search error: ${res.status}`);

  const html = await res.text();
  const $ = load(html);

  const first = $(
    "div.mw-search-results .mw-search-result a.mw-search-result-heading"
  )
    .first();

  const href = first.attr("href");
  if (!href) throw new Error(`Bulbapedia search gave no result for ${pokemonName}`);

  const absolute = href.startsWith("http")
    ? href
    : `https://bulbapedia.bulbagarden.net${href}`;

  return absolute;
}

function extractMainTextFromBulbapedia(html) {
  const $ = load(html);
  const content = $("#mw-content-text");
  if (!content || content.length === 0) return "";

  // Remove non-narrative UI blocks.
  content.find("table.infobox, .infobox, table, sup, style, script").remove();
  content.find(".mw-editsection, .mw-jump-link, .mw-headline").remove();

  // Extract paragraphs to keep chunking coherent.
  const paragraphs = content
    .find("p")
    .toArray()
    .map((p) => $(p).text());

  const text = paragraphs.join("\n\n");
  return normalizeSpace(text);
}

async function embedTextRestV1Beta({ apiKey, embeddingModel, text }) {
  const model = embeddingModel.startsWith("models/") ? embeddingModel : `models/${embeddingModel}`;
  const url = `https://generativelanguage.googleapis.com/v1beta/${model}:embedContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      content: {
        parts: [{ text }],
      },
    }),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
    throw new Error(`Gemini embedContent failed (${res.status}): ${msg}`);
  }

  const values = json?.embedding?.values;
  if (!Array.isArray(values) || !values.every((x) => typeof x === "number")) {
    throw new Error("Failed to extract embedding.values from Gemini REST response.");
  }
  return values;
}

async function listModelsV1Beta(apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: "GET" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
    throw new Error(`ListModels failed (${res.status}): ${msg}`);
  }
  return json?.models ?? [];
}

async function resolveEmbeddingModel({ apiKey, requestedModel }) {
  if (!requestedModel || requestedModel === "auto") {
    const models = await listModelsV1Beta(apiKey);
    const embedCapable = models.filter((m) => {
      const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
      return methods.includes("embedContent") || methods.includes("embedText");
    });
    if (!embedCapable.length) {
      throw new Error(
        "No embedding-capable Gemini models found. Run `npm run gemini:models` to inspect available models."
      );
    }
    return embedCapable[0].name; // already "models/..."
  }

  return requestedModel;
}

async function main() {
  const supabaseUrl = env("SUPABASE_URL");
  const serviceRole = env("SUPABASE_SERVICE_ROLE_KEY");
  const geminiKey = env("GEMINI_API_KEY");

  if (!supabaseUrl || !serviceRole || !geminiKey) {
    console.error(
      "Missing env vars. Need SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY."
    );
    process.exit(1);
  }

  const scrapeLimit = envInt("BULBAPEDIA_SCRAPE_LIMIT", 60);
  const chunkMaxChars = envInt("CHUNK_MAX_CHARS", 1400);
  const batchInsertSize = envInt("BATCH_INSERT_SIZE", 10);
  const delayMs = envInt("BULBAPEDIA_DELAY_MS", 250);
  const dryRun = env("DRY_RUN", "false") === "true";

  const embeddingModelRequested = env("GEMINI_EMBEDDING_MODEL", "auto");
  const embeddingDimExpected = envInt("EMBEDDING_DIM", 768);
  const embeddingModel = await resolveEmbeddingModel({
    apiKey: geminiKey,
    requestedModel: embeddingModelRequested,
  });
  console.log(`Using embedding model: ${embeddingModel}`);

  const supabase = createClient(supabaseUrl, serviceRole, { auth: { persistSession: false } });

  const pokemonNames = await getPokemonNames(scrapeLimit);
  console.log(`Scraping ${pokemonNames.length} Pokemon pages from Bulbapedia...`);

  let insertedRows = 0;

  for (let i = 0; i < pokemonNames.length; i++) {
    const pokemonName = pokemonNames[i];

    console.log(`\n[${i + 1}/${pokemonNames.length}] ${pokemonName}`);

    let pageUrl = null;
    try {
      pageUrl = await findBulbapediaPageUrl(pokemonName);
    } catch (e) {
      console.warn(`- Skip: cannot find Bulbapedia page URL (${e?.message ?? e})`);
      continue;
    }

    let html = null;
    try {
      const r = await fetch(pageUrl);
      if (!r.ok) throw new Error(`HTML fetch failed: ${r.status}`);
      html = await r.text();
    } catch (e) {
      console.warn(`- Skip: cannot fetch Bulbapedia HTML (${e?.message ?? e})`);
      continue;
    }

    const mainText = extractMainTextFromBulbapedia(html);
    if (!mainText || mainText.length < 800) {
      console.warn(`- Skip: text too small (${mainText.length} chars)`);
      continue;
    }

    const paragraphs = mainText.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
    const chunks = splitIntoChunks(paragraphs, chunkMaxChars);
    console.log(`- Chunks: ${chunks.length} (max ~${chunkMaxChars} chars each)`);

    const rowsBuffer = [];
    let chunkIndex = 0;

    for (const chunk of chunks) {
      chunkIndex += 1;

      console.log(`  Embedding chunk ${chunkIndex}/${chunks.length}...`);
      const embedding = await embedTextRestV1Beta({
        apiKey: geminiKey,
        embeddingModel,
        text: chunk,
      });
      if (embedding.length !== embeddingDimExpected) {
        console.warn(
          `  - Warning: embedding dim mismatch. expected=${embeddingDimExpected}, got=${embedding.length}. Proceeding anyway.`
        );
      }

      if (dryRun) {
        continue;
      }

      rowsBuffer.push({
        pokemon_name: pokemonName,
        source_url: pageUrl,
        content: chunk,
        embedding,
      });

      if (rowsBuffer.length >= batchInsertSize) {
        const { error } = await supabase.from("pokemon_lore").insert(rowsBuffer);
        if (error) throw error;
        insertedRows += rowsBuffer.length;
        rowsBuffer.length = 0;
      }

      // Small delay to reduce pressure.
      await sleep(delayMs);
    }

    if (!dryRun && rowsBuffer.length) {
      const { error } = await supabase.from("pokemon_lore").insert(rowsBuffer);
      if (error) throw error;
      insertedRows += rowsBuffer.length;
    }
  }

  console.log(`\nDone. Inserted rows: ${insertedRows}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

