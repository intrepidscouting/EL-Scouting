// Backups. Export writes everything to one JSON file.
// Import reads files from this app AND from the earlier claude.ai / offline versions of elscouting
// (those used different field names and ids, so they're converted here).
import { TABLES } from "./data";
import { newId } from "./utils";

export function exportBackup(data) {
  return JSON.stringify({
    app: "elscouting", version: 2, exportedAt: new Date().toISOString(),
    tables: Object.fromEntries(TABLES.map((t) => [t, data[t]])),
  }, null, 1);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns [{table, row}] in an order that respects links between records. */
export function readBackup(json) {
  if (json?.version === 2 && json.tables) {
    return TABLES.flatMap((t) => (json.tables[t] || []).filter((r) => r && UUID.test(r.id)).map((row) => ({ table: t, row })));
  }
  // Version 1: the claude.ai / offline single-file app.
  const docs = Array.isArray(json?.docs) ? json.docs : [];
  const ids = {};
  const id = (old) => (old ? (ids[old] ||= newId()) : null);
  const out = [];
  const of = (k) => docs.filter((d) => d && d.kind === k);
  for (const c of of("comp")) out.push({ table: "competitions", row: { id: id(c.id), name: c.name, country: c.country, season: c.season, age_group: c.ageGroup, tier: c.tier ? String(c.tier) : null } });
  for (const t of of("team")) out.push({ table: "teams", row: { id: id(t.id), name: t.name, competition_id: t.compId ? id(t.compId) : null } });
  for (const p of of("player")) out.push({ table: "players", row: { id: id(p.id), team_id: p.teamId ? id(p.teamId) : null, name: p.name, number: p.number, position: p.position, dob: p.dob, nationality: p.nationality, height: p.height, foot: p.foot, build: p.build, pronoun: p.pronoun, maturity: p.maturity, info: p.info, watch: !!p.watch, source: p.source } });
  for (const o of of("obs")) out.push({ table: "observations", row: { id: id(o.id), player_id: id(o.playerId), competition_id: o.compId ? id(o.compId) : null, date: o.date, opponent: o.opponent, mode: o.mode, position: o.position, minutes: o.minutes, quick: !!o.quick, ratings: o.ratings || {}, headline: o.headline || {}, notes: o.notes || [], current_level: o.current ?? null, potential: o.potential ?? null } });
  for (const r of of("report")) out.push({ table: "reports", row: { id: id(r.id), player_id: id(r.playerId), format: r.format, text: r.text, recommendation: r.recommendation, suggested: r.suggested, override_reason: r.override } });
  return out;
}
