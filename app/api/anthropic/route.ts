import { NextResponse } from "next/server";

type AnthropicMessage = {
  role: "user" | "assistant";
  content: string;
};

type AnthropicProxyBody = {
  apiKey?: string;
  model?: string;
  max_tokens?: number;
  system?: string;
  messages?: AnthropicMessage[];
};

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AnthropicProxyBody;
    const apiKey = body.apiKey?.trim();
    if (!apiKey) {
      return NextResponse.json({ error: "Missing API key" }, { status: 400 });
    }

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: body.model,
        max_tokens: body.max_tokens ?? 1000,
        system: body.system ?? "",
        messages: body.messages ?? []
      })
    });

    const text = await response.text();
    const contentType = response.headers.get("content-type") ?? "application/json";
    return new NextResponse(text, {
      status: response.status,
      headers: {
        "content-type": contentType
      }
    });
  } catch (cause) {
    return NextResponse.json(
      {
        error: cause instanceof Error ? cause.message : "Anthropic proxy failed"
      },
      { status: 500 }
    );
  }
}
