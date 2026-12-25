// Builds the two report drafts from a player's averages, phrase bank and notes.
import { BY_ID, CORNERS, POS_NAME, GROUP_LINE, BAND_TEXT, VERDICT, POTENTIAL, KEY_ATTRS, CORNER_ADJ, WHERE } from "./constants";
import { profile, rankAttrs } from "./scoring";
import { f1, round, age, fmtDate, today, cap, an, pron } from "./utils";

const qualWord = (x) => ({ 5: "excellent", 4: "good", 3: "decent", 2: "limited", 1: "poor" })[round(x)];

export function positionsSeen(p, pr) {
  const s = new Set(pr.obs.map((o) => o.position).filter(Boolean));
  if (!s.size && p.position) s.add(p.position);
  return [...s];
}

export function structuredReport(p, ctx) {
  const pr = profile(p, ctx.observations);
  const t = ctx.team, c = ctx.competition, a = age(p.dob);
  const ranked = rankAttrs(pr);
  const strengths = ranked.filter((r) => r.avg >= 4);
  const weaknesses = ranked.filter((r) => r.avg <= 2.4).reverse();
  const dev = ranked.filter((r) => r.avg >= 2.5 && r.avg < 3.5 && r.trend && r.trend.d >= 0.5);
  const L = [];
  L.push(`# ${p.name}`);
  L.push([POS_NAME[p.position] || p.position, t && t.name, c && c.name, a != null ? `Age ${a}` : null, p.foot ? `${p.foot}-footed` : null, p.height || null].filter(Boolean).join(" · "));
  L.push(`Viewings: ${pr.n} (${pr.live} live, ${pr.video} video) · Confidence: ${pr.confidence} · Report date: ${fmtDate(today())}`);
  L.push("", "## Summary");
  let sum = `${p.name} (${[a, POS_NAME[p.position] || p.position, t && t.name].filter((x) => x != null && x !== "").join(", ")}) was seen ${pr.n} time${pr.n === 1 ? "" : "s"} (${pr.confidence.toLowerCase()} confidence).`;
  if (pr.overall != null) sum += ` Overall ${f1(pr.overall)}, recommendation ${BAND_TEXT[pr.band]}.`;
  if (strengths.length) sum += ` Stands out for ${strengths.slice(0, 2).map((r) => `${r.a.noun} (${f1(r.avg)})`).join(" and ")}.`;
  if (weaknesses.length) sum += ` The main concern is ${weaknesses[0].a.noun} (${f1(weaknesses[0].avg)}).`;
  L.push(sum, "");
  if (strengths.length) {
    L.push("## Strengths");
    strengths.slice(0, 6).forEach((r) => L.push(`- **${r.a.name} (${f1(r.avg)}):** ${r.a.lines[round(r.avg)]}`));
    L.push("");
  }
  if (weaknesses.length) {
    L.push("## Weaknesses");
    weaknesses.slice(0, 4).forEach((r) => L.push(`- **${r.a.name} (${f1(r.avg)}):** ${r.a.lines[round(r.avg)]}`));
    L.push("");
  }
  if (dev.length) {
    L.push("## Development areas");
    dev.forEach((r) => L.push(`- **${r.a.name}:** has risen from ${f1(r.trend.from)} to ${f1(r.trend.to)} across viewings.`));
    L.push("");
  }
  L.push("## By phase");
  ["In possession", "Out of possession", "Transitions"].forEach((g) => {
    if (pr.phases[g] != null) L.push(`- **${g} (${f1(pr.phases[g])})** ${GROUP_LINE[round(pr.phases[g])]}`);
  });
  L.push("", "## By corner");
  CORNERS.forEach((g) => { if (pr.corners[g] != null) L.push(`- **${g} (${f1(pr.corners[g])})** ${GROUP_LINE[round(pr.corners[g])]}`); });
  const notes = pr.obs.flatMap((o) => (o.notes || []).map((n) => ({ ...n, o })));
  if (notes.length) {
    L.push("", "## Scout notes");
    notes.forEach((n) => L.push(`- [${n.group}${n.minute ? `, ${n.minute}'` : ""}] ${n.text} (${fmtDate(n.o.date)}${n.o.opponent ? ` vs ${n.o.opponent}` : ""})`));
  }
  L.push("", "## Verdict");
  const cp = [pr.current != null ? `Current level ${f1(pr.current)}` : null, pr.potential != null ? `Potential ${f1(pr.potential)}` : null].filter(Boolean).join(" · ");
  if (cp) L.push(cp);
  if (pr.band) {
    L.push(`**Recommendation: ${BAND_TEXT[pr.band]}.** ${VERDICT[pr.band]}${pr.potential != null ? " " + POTENTIAL[round(pr.potential)] : ""}${pr.confidence === "Low" ? " Needs more viewings." : ""}`);
  }
  return L.join("\n");
}

export function narrativeReport(p, ctx) {
  const pr = profile(p, ctx.observations), P = pron(p);
  const ranked = rankAttrs(pr);
  const used = new Set();
  const top = (filter, min) => {
    const r = ranked.find((r) => !used.has(r.a.id) && r.avg >= min && filter(r.a));
    if (r) used.add(r.a.id);
    return r;
  };
  const posNoun = (POS_NAME[p.position] || "player").toLowerCase();

  // Paragraph 1: profile and role
  const phys = top((a) => a.corner === "Physical", 3.5);
  const tech = top((a) => a.phase === "In possession", 3.5);
  let p1 = p.height ? `Around ${p.height}` : cap(`${an(posNoun)} ${posNoun}`);
  const withs = [phys && `${qualWord(phys.avg)} ${phys.a.noun}`, tech && `${qualWord(tech.avg)} ${tech.a.noun}`].filter(Boolean);
  p1 += withs.length ? ` with ${withs.join(" and ")}.` : ".";
  pr.obs.flatMap((o) => o.notes || [])
    .filter((n) => ["In possession", "Tactical", "Transitions"].includes(n.group))
    .slice(0, 2)
    .forEach((n) => { let s = cap(n.text.trim()); if (!/[.!?]$/.test(s)) s += "."; p1 += " " + s; });
  const ip = top((a) => a.phase === "In possession" || a.corner === "Tactical", 4);
  if (ip) p1 += " " + ip.a.lines[round(ip.avg)];

  // Paragraph 2: physical side and end product
  const p2 = [];
  const str = pr.attr.strength, bal = pr.attr.balance;
  if (str) {
    used.add("strength");
    if (str.avg >= 3) p2.push(`Has ${str.avg >= 4 ? "the" : "enough"} strength to ride contact${bal && bal.avg >= 3.5 ? " and stay balanced under pressure" : ""}.`);
    else p2.push(BY_ID.strength.lines[round(str.avg)]);
  }
  (KEY_ATTRS[p.position] || []).filter((id) => pr.attr[id] && !used.has(id)).slice(0, 2)
    .forEach((id) => { used.add(id); p2.push(BY_ID[id].lines[round(pr.attr[id].avg)]); });
  ranked.filter((r) => r.avg <= 2.4 && !used.has(r.a.id)).reverse().slice(0, 2)
    .forEach((r) => { used.add(r.a.id); p2.push(`${r.a.lines[round(r.avg)]} ${cap(P.s)} would benefit from work on ${P.p} ${r.a.noun}.`); });
  const oop = top((a) => a.phase === "Out of possession" || a.corner === "Mental", 4);
  if (oop) p2.push(oop.a.lines[round(oop.avg)]);

  // Paragraph 3: flashes of quality and the summary line
  const p3 = [];
  const glimpse = ranked.find((r) => !used.has(r.a.id) && r.avg >= 2.5 && r.avg < 4 && ((r.trend && r.trend.d >= 0.5) || r.max >= 4));
  if (glimpse) p3.push(`Has shown glimpses of ${glimpse.a.noun === "vision" ? "real vision" : "quality in " + P.p + " " + glimpse.a.noun}, which could develop with more game time.`);
  const best = CORNERS.filter((g) => pr.corners[g] != null).sort((x, y) => pr.corners[y] - pr.corners[x])[0];
  const adj = best && pr.corners[best] >= 3.5 ? CORNER_ADJ[best] : "";
  const seen = [...new Set(positionsSeen(p, pr).map((c) => WHERE[c]).filter(Boolean))];
  const lead = adj ? `${an(adj)} ${adj} ${posNoun}` : `${an(posNoun)} ${posNoun}`;
  const where = seen.length > 1 ? ` who can play ${seen.slice(0, -1).join(", ")} or ${seen.at(-1)}` : "";
  p3.push(`Overall, ${P.is} ${lead}${where}.`);
  return [p1, p2.join(" "), p3.join(" ")].filter((s) => s.trim()).join("\n\n");
}

/** The instruction sent to Claude for "Polish with Claude". */
export function polishPrompt(p, ctx, format, draft) {
  const pr = profile(p, ctx.observations), P = pron(p);
  const ranked = rankAttrs(pr).map((r) => `${r.a.name}: ${f1(r.avg)} (${r.n} viewing${r.n > 1 ? "s" : ""})`).join("\n");
  const notes = pr.obs.flatMap((o) => (o.notes || []).map((n) => `[${n.group}${n.minute ? `, ${n.minute}'` : ""}] ${n.text}`)).join("\n") || "none";
  const style = format === "narrative"
    ? `Write a narrative scouting report: exactly three short paragraphs, no headings, no bullet points, no numbers or scores. British English, third person, pronoun "${P.s}". Paragraph 1: height or build, standout trait, where the player likes to play and move, link play. Paragraph 2: how the player handles contact, then the main action for the position with a strength, a caveat and what would improve it ("can be a bit … and would benefit from …"). Paragraph 3: a quality shown in flashes ("has shown glimpses of …") and a closing line that starts "Overall, ${P.is} a …" naming the player type and positions. Use qualifiers that match the scores: 5 excellent, 4 good, 3 decent or "has enough … to", 2 "a bit …" or "would benefit from", 1 "struggles to". Leave out average attributes.`
    : `Tidy this structured scouting report. Keep every heading, every number and the recommendation exactly as they are. Improve the wording so it reads like a professional scout wrote it, in British English, using the pronoun "${P.s}". Keep it concise.`;
  return `${style}
Only use the facts below. Do not invent events, matches or numbers. Reply with only the report text.

PLAYER: ${p.name}; position ${POS_NAME[p.position] || p.position}; team ${ctx.team?.name || "unknown"}; age ${age(p.dob) ?? "unknown"}; height ${p.height || "unknown"}; foot ${p.foot || "unknown"}; build ${p.build || "unknown"}; positions observed: ${positionsSeen(p, pr).join(", ")}.
VIEWINGS: ${pr.n}. Overall ${f1(pr.overall)}. Recommendation ${pr.band || "none"}. Current level ${f1(pr.current)}, potential ${f1(pr.potential)}.
ATTRIBUTE AVERAGES (1-5, highest first):
${ranked}
SCOUT NOTES:
${notes}

CURRENT DRAFT:
${draft}`;
}
