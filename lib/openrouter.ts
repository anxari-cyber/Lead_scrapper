import "server-only";

/**
 * Minimal server-only client for the OpenRouter chat completions API.
 * The API key is read from process.env and never sent to the browser.
 */
const DEFAULT_MODEL = "openrouter/free"; // auto-router: picks a free model that is currently working
// Tried in order when the chosen model is unavailable, rate limited or empty.
const FALLBACK_MODELS = [
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
];

export class AgentError extends Error {}

export async function askAI(system: string, prompt: string, maxTokens = 800): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) {
    throw new AgentError(
      "The OpenRouter API key is missing. Add OPENROUTER_API_KEY in the Secrets panel, then click Retry.",
    );
  }
  // Optional override first; if it fails, the working default auto-router is used next.
  const custom = process.env.OPENROUTER_MODEL?.trim();
  const models = Array.from(new Set([...(custom ? [custom] : []), DEFAULT_MODEL, ...FALLBACK_MODELS]));
  let lastErr: unknown;
  for (const model of models) {
    try {
      return await callModel(key, model, system, prompt, maxTokens);
    } catch (err) {
      lastErr = err;
      // A bad key will fail on every model, so stop early.
      if (err instanceof AgentError && err.message.includes("key was rejected")) throw err;
    }
  }
  throw lastErr;
}

async function callModel(
  key: string,
  model: string,
  system: string,
  prompt: string,
  maxTokens: number,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 90_000);
  let res: Response;
  try {
    res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens + 1000,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt },
        ],
      }),
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    throw new AgentError(aborted ? "OpenRouter took too long to respond." : "Could not reach the OpenRouter API.");
  } finally {
    clearTimeout(timer);
  }

  const data = (await res.json().catch(() => null)) as
    | { choices?: { message?: { content?: string } }[]; error?: { message?: string } }
    | null;
  if (!res.ok) {
    const detail = data?.error?.message ?? `HTTP ${res.status}`;
    if (res.status === 429)
      throw new AgentError("OpenRouter rate limit reached, wait a minute and click Retry.");
    if (res.status === 401 || res.status === 403)
      throw new AgentError("The OpenRouter API key was rejected. Check OPENROUTER_API_KEY.");
    throw new AgentError(`OpenRouter API error: ${detail}`);
  }
  const text = (data?.choices?.[0]?.message?.content ?? "").trim();
  if (!text) throw new AgentError("OpenRouter returned an empty response.");
  return text;
}

/** Extracts the first JSON object from a model reply. */
export function parseJsonObject<T>(text: string): T {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AgentError("The model's reply was not in the expected format.");
  try {
    return JSON.parse(text.slice(start, end + 1)) as T;
  } catch {
    throw new AgentError("The model's reply could not be read (invalid JSON).");
  }
}
