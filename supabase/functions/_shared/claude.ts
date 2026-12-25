// Shared helpers for the Edge Functions that talk to Claude.
// The API key lives only on the server: set it with
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// Optionally pick a model:  supabase secrets set ANTHROPIC_MODEL=claude-sonnet-5-5

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

export function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

// deno-lint-ignore no-explicit-any
export async function askClaude(content: any[], maxTokens = 8000): Promise<string> {
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) throw new Error("ANTHROPIC_API_KEY is not set on the server.");
  const model = Deno.env.get("ANTHROPIC_MODEL") ?? "claude-sonnet-5-5";
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({ model, max_tokens: maxTokens, messages: [{ role: "user", content }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message ?? `Claude API error ${res.status}`);
  // deno-lint-ignore no-explicit-any
  return (data.content ?? []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
}

// Reads JSON out of Claude's reply, tolerating a code fence or a sentence around it.
export function parseJson(text: string): unknown {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fence ? fence[1] : text;
  try { return JSON.parse(body); } catch { /* fall through */ }
  const start = body.search(/[\[{]/);
  const end = Math.max(body.lastIndexOf("}"), body.lastIndexOf("]"));
  if (start >= 0 && end > start) return JSON.parse(body.slice(start, end + 1));
  throw new Error("Claude's answer couldn't be read as JSON.");
}
