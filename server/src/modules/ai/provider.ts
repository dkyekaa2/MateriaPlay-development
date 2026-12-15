import { env, geminiApiKey, resolveActiveProvider } from "../../config/env";

/**
 * LLM provider abstraction. Providers only return raw text; parsing and
 * validation happen in the generation service (never trust model output).
 */
export interface LLMRequest {
  system: string;
  user: string;
  temperature?: number;
}

export interface LLMProvider {
  readonly name: string;
  completeJSON(req: LLMRequest): Promise<string>;
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), env.AI_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Works with OpenAI and any OpenAI-compatible endpoint (OpenRouter, Groq, Ollama, LM Studio...). */
class OpenAICompatibleProvider implements LLMProvider {
  readonly name = "openai";
  async completeJSON(req: LLMRequest): Promise<string> {
    const base = (env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetchWithTimeout(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(env.AI_API_KEY ? { Authorization: `Bearer ${env.AI_API_KEY}` } : {}),
      },
      body: JSON.stringify({
        model: env.AI_MODEL || "gpt-4o-mini",
        temperature: req.temperature ?? 0.4,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: req.system },
          { role: "user", content: req.user },
        ],
      }),
    });
    if (!res.ok) throw new Error(`AI provider error ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new Error("AI provider returned an empty response");
    return content;
  }
}

class GeminiProvider implements LLMProvider {
  readonly name = "gemini";
  async completeJSON(req: LLMRequest): Promise<string> {
    if (!geminiApiKey) throw new Error("GEMINI_API_KEY is not configured in .env");
    const model = env.AI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const base = (env.AI_BASE_URL?.trim() || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");
    const res = await fetchWithTimeout(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiApiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.user }] }],
        generationConfig: { temperature: req.temperature ?? 0.4, responseMimeType: "application/json" },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = (await res.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("");
    if (!text) throw new Error("Gemini API returned an empty response");
    return text;
  }
}

/** Returns the configured real provider, or null in demo mode. */
export function getProvider(): LLMProvider | null {
  switch (resolveActiveProvider()) {
    case "openai":
      return new OpenAICompatibleProvider();
    case "gemini":
      return new GeminiProvider();
    default:
      return null;
  }
}

export function generationModeLabel(): string {
  const active = resolveActiveProvider();
  return active === "demo" ? "demo" : `ai:${active}`;
}

/** Extracts the first JSON object from a model response (handles ```json fences). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("No JSON object found in AI response");
  return JSON.parse(candidate.slice(start, end + 1));
}
