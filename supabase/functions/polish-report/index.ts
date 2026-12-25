// Rewrites a report draft in a scout's voice. The app builds the full instruction
// (format rules, the player's averages, notes and the current draft) and sends it here.
// Body: { prompt: string }   Reply: { text: string }
import { askClaude, cors, json } from "../_shared/claude.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { prompt } = await req.json();
    if (!prompt || typeof prompt !== "string") return json({ error: "Missing prompt." }, 400);
    const text = await askClaude([{ type: "text", text: prompt.slice(0, 60000) }], 4000);
    return json({ text: text.trim() });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
