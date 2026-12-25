// All the maths: per-observation scores, averages across viewings, trend,
// confidence and the suggested A–D recommendation.
import { ATTRS, BY_ID, PHASES, CORNERS } from "./constants";
import { mean, isNum, age } from "./utils";

export function attrsFor(position) {
  return position === "GK"
    ? ATTRS.filter((a) => a.gk || a.phase === "Transitions" || a.phase === "General")
    : ATTRS.filter((a) => !a.gk);
}
const inGroup = (a, g) => (PHASES.includes(g) ? a.phase === g : a.corner === g);

export function obsGroupScore(o, g) {
  const vals = Object.entries(o.ratings || {})
    .filter(([id, v]) => isNum(v) && BY_ID[id] && inGroup(BY_ID[id], g))
    .map(([, v]) => v);
  if (vals.length) return mean(vals);
  const h = o.headline && o.headline[g];
  return isNum(h) ? h : null;
}

export function obsOverall(o) {
  const c = CORNERS.map((g) => obsGroupScore(o, g)).filter((v) => v != null);
  if (c.length) return mean(c);
  const p = PHASES.map((g) => obsGroupScore(o, g)).filter((v) => v != null);
  return p.length ? mean(p) : null;
}

export function sortObs(list) {
  return [...list].sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.created_at || "").localeCompare(b.created_at || ""));
}

/** Everything the profile page and the reports need, from one player's observations. */
export function profile(player, observations) {
  const obs = sortObs(observations.filter((o) => o.player_id === player.id));
  const attr = {};
  for (const a of ATTRS) {
    const series = obs.map((o) => o.ratings && o.ratings[a.id]).filter(isNum);
    if (!series.length) continue;
    let trend = null;
    if (series.length >= 3) {
      const h = Math.floor(series.length / 2);
      const early = mean(series.slice(0, h)), late = mean(series.slice(-h));
      trend = { from: early, to: late, d: late - early };
    }
    attr[a.id] = { avg: mean(series), n: series.length, series, trend, max: Math.max(...series) };
  }
  const group = (g) => {
    const v = ATTRS.filter((a) => inGroup(a, g) && attr[a.id]).map((a) => attr[a.id].avg);
    if (v.length) return mean(v);
    const h = obs.map((o) => o.headline && o.headline[g]).filter(isNum);
    return h.length ? mean(h) : null;
  };
  const phases = Object.fromEntries(PHASES.map((g) => [g, group(g)]));
  const corners = Object.fromEntries(CORNERS.map((g) => [g, group(g)]));
  const cv = CORNERS.map((g) => corners[g]).filter((v) => v != null);
  const pv = ["In possession", "Out of possession", "Transitions"].map((g) => phases[g]).filter((v) => v != null);
  const overall = cv.length ? mean(cv) : pv.length ? mean(pv) : null;

  const per = obs.map(obsOverall).filter((v) => v != null);
  let trend = null;
  if (per.length >= 4) {
    const d = mean(per.slice(-3)) - mean(per.slice(0, -3));
    trend = d > 0.2 ? "up" : d < -0.2 ? "down" : "flat";
  }
  const n = obs.length;
  const confidence = n === 0 ? "None" : n <= 2 ? "Low" : n <= 4 ? "Medium" : "High";
  const live = obs.filter((o) => o.mode !== "video").length;
  const current = mean(obs.map((o) => o.current_level).filter(isNum));
  const potential = mean(obs.map((o) => o.potential).filter(isNum));

  let band = null;
  if (overall != null) {
    band = overall >= 4 ? "A" : overall >= 3.5 ? "B" : overall >= 3 ? "C" : "D";
    const a = age(player.dob);
    // A young player with high potential moves up one band.
    if (potential != null && potential >= 3.5 && a != null && a <= 21 && band !== "A") band = { B: "A", C: "B", D: "C" }[band];
  }
  return {
    obs, n, live, video: n - live, attr, phases, corners, overall, per,
    range: per.length ? [Math.min(...per), Math.max(...per)] : null,
    trend, confidence, band, current, potential,
  };
}

export function rankAttrs(pr) {
  return Object.entries(pr.attr)
    .map(([id, s]) => ({ a: BY_ID[id], ...s }))
    .sort((x, y) => y.avg - x.avg || y.n - x.n);
}
