// Reads players out of squad lists, tournament booklets (PDF) and screenshots (images).
// Body: { text?: string, team?: string, files?: [{ name, media_type, data (base64) }] }
// Reply: { players: [{ name, team, number, position, dob, nationality, height, foot, notes }] }
import { askClaude, cors, json, parseJson } from "../_shared/claude.ts";

const PROMPT = `You are reading a football document: an official squad list, a tournament booklet, or a screenshot from a data site. Extract every player listed.
Reply with only JSON in this shape:
{"players":[{"name":"","team":"","number":"","position":"","dob":"","nationality":"","height":"","foot":"","notes":""}]}
Rules:
- position: one of GK, RB, CB, LB, RWB, LWB, DM, CM, AM, RW, LW, ST, or "" if unknown. Map words: Goalkeeper=GK, Defender=CB, Full-back=RB or LB if the side is given, Midfielder=CM, Forward/Striker=ST, Winger=RW or LW if the side is given.
- dob: YYYY-MM-DD when a full date is given, otherwise "".
- height: as written (for example 1.78 m or 5'9).
- foot: Right, Left, Both, or "".
- team: the team the player is listed under, or "" if not shown.
- notes: any stats shown for the player (appearances, minutes, goals), very short, or "".
- Never invent values. Leave unknown fields as "".`;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { text = "", team = "", files = [] } = await req.json();
    // deno-lint-ignore no-explicit-any
    const content: any[] = [];
    for (const f of files.slice(0, 10)) {
      if (f.media_type === "application/pdf") {
        content.push({ type: "document", source: { type: "base64", media_type: "application/pdf", data: f.data } });
      } else if (IMAGE_TYPES.includes(f.media_type)) {
        content.push({ type: "image", source: { type: "base64", media_type: f.media_type, data: f.data } });
      }
    }
    let prompt = PROMPT;
    if (team) prompt += `\nAll players in this file belong to the team "${team}" unless the document says otherwise.`;
    if (text) prompt += `\n\nDOCUMENT TEXT:\n${String(text).slice(0, 150000)}`;
    if (!content.length && !text) return json({ error: "Send a file or some text." }, 400);
    content.push({ type: "text", text: prompt });
    const reply = await askClaude(content, 16000);
    const parsed = parseJson(reply) as { players?: unknown[] } | unknown[];
    const players = Array.isArray(parsed) ? parsed : parsed?.players ?? [];
    return json({ players });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 500);
  }
});
