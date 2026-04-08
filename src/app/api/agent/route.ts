import { NextResponse } from "next/server";
import { handleAgentQuery } from "@/lib/agent/agent";

type RequestPayload = {
  query?: unknown;
};

export async function POST(req: Request) {
  try {
    const json = (await req.json()) as RequestPayload;
    const query = typeof json.query === "string" ? json.query : null;

    if (!query || !query.trim()) {
      return NextResponse.json({ error: "Missing field: query" }, { status: 400 });
    }

    const result = await handleAgentQuery({ query });
    return NextResponse.json(result, { status: 200 });
  } catch (e: any) {
    return NextResponse.json(
      { error: String(e?.message ?? e ?? "Unknown error") },
      { status: 500 }
    );
  }
}

