import "dotenv/config";

function env(name, fallback = undefined) {
  const v = process.env[name];
  if (v === undefined || v === "") return fallback;
  return v;
}

async function listModels(apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, { method: "GET" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = json?.error?.message ?? JSON.stringify(json).slice(0, 300);
    throw new Error(`ListModels failed (${res.status}): ${msg}`);
  }
  return json?.models ?? [];
}

async function main() {
  const apiKey = env("GEMINI_API_KEY");
  if (!apiKey) {
    console.error("Missing GEMINI_API_KEY in .env");
    process.exit(1);
  }

  const models = await listModels(apiKey);
  if (!models.length) {
    console.log("No models returned.");
    return;
  }

  console.log(`Found ${models.length} models.\n`);

  for (const m of models) {
    const name = m?.name ?? "-";
    const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
    const methodStr = methods.length ? methods.join(", ") : "-";
    console.log(`${name}\n  supportedGenerationMethods: ${methodStr}\n`);
  }

  const embedCapable = models.filter((m) => {
    const methods = Array.isArray(m?.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
    return methods.includes("embedContent") || methods.includes("embedText");
  });

  if (embedCapable.length) {
    console.log("Embedding-capable candidates:");
    for (const m of embedCapable) {
      console.log(`- ${m.name}`);
    }
  } else {
    console.log("No embedding-capable models found for this API key.");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

