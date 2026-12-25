import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LABEL, POS_NAME, POSITIONS } from "../lib/constants";
import { f1, scoreColor, age, isNum } from "../lib/utils";
import { profile } from "../lib/scoring";
import { useData } from "../lib/data";

/* ---------- toast ---------- */
export function toast(msg) { window.dispatchEvent(new CustomEvent("es-toast", { detail: msg })); }
export function Toaster() {
  const [msg, setMsg] = useState(null);
  useEffect(() => {
    let t;
    const on = (e) => { setMsg(e.detail); clearTimeout(t); t = setTimeout(() => setMsg(null), 2800); };
    window.addEventListener("es-toast", on);
    return () => window.removeEventListener("es-toast", on);
  }, []);
  return msg ? <div className="toast" role="status">{msg}</div> : null;
}

/* ---------- small pieces ---------- */
export function ScoreChip({ value }) {
  if (value == null) return <span className="score none">–</span>;
  return <span className="score" style={{ background: scoreColor(value) }}>{f1(value)}</span>;
}
export function Band({ band, big }) {
  return band ? <span className={`band ${band}`} style={big ? { fontSize: 22 } : undefined}>{band}</span> : null;
}
export function BackButton({ to, label = "Back" }) {
  const nav = useNavigate();
  return <div><button className="btn ghost sm" onClick={() => (to ? nav(to) : nav(-1))}>← {label}</button></div>;
}
export function Empty({ children }) { return <div className="empty">{children}</div>; }

export function RateRow({ value, onChange, label, allowNO = true }) {
  return (
    <div className="rate" role="group" aria-label={label} style={allowNO ? undefined : { gridTemplateColumns: "repeat(5,minmax(0,1fr))" }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" data-v={n} aria-pressed={value === n} title={`${n} – ${LABEL[n]}`}
          onClick={() => onChange(value === n ? null : n)}>{n}</button>
      ))}
      {allowNO && (
        <button type="button" className="no" data-v="NO" aria-pressed={value === "NO"} title="Not observed"
          onClick={() => onChange(value === "NO" ? null : "NO")}>N/O</button>
      )}
    </div>
  );
}

export function Seg({ options, value, onChange, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)}>{l}</button>
      ))}
    </div>
  );
}

export function Confirm({ text, onYes, onNo, yes = "Delete", no = "Keep" }) {
  return (
    <div className="confirm">{text}
      <button type="button" className="btn danger sm" onClick={onYes}>{yes}</button>
      <button type="button" className="btn sm" onClick={onNo}>{no}</button>
    </div>
  );
}

export function PositionSelect({ id, value, onChange, allowEmpty }) {
  return (
    <select id={id} value={value || ""} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">All</option>}
      {POSITIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
    </select>
  );
}

/* ---------- player list row ---------- */
export function PlayerRow({ p, to }) {
  const { teamOf, compOf, observations } = useData();
  const t = teamOf(p), c = compOf(p), pr = profile(p, observations), a = age(p.dob);
  return (
    <Link className="item" to={to || `/players/${p.id}`} style={{ color: "inherit", textDecoration: "none" }}>
      <div className="score" style={{ background: "var(--band)", minWidth: 38 }}>{p.position || "–"}</div>
      <div className="grow">
        <div className="t">{p.watch && <span className="star" aria-label="Watchlist">★ </span>}{p.name}</div>
        <div className="s">{[t?.name, c?.name, a != null ? `${a} yrs` : null, pr.n ? `${pr.n} viewing${pr.n > 1 ? "s" : ""}` : "Not seen yet"].filter(Boolean).join(" · ")}</div>
      </div>
      <Band band={pr.band} />
      <ScoreChip value={pr.overall} />
    </Link>
  );
}

/* ---------- search + filters shared by Players and Observe ---------- */
export function usePlayerFilters() {
  const [f, setF] = useState({ q: "", c: "", t: "", p: "", s: "name", w: "" });
  const { players, teamOf, observations } = useData();
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value, ...(k === "c" ? { t: "" } : {}) }));
  const q = f.q.toLowerCase().trim();
  let list = players.filter((p) => {
    const t = teamOf(p);
    if (q && !p.name.toLowerCase().includes(q)) return false;
    if (f.c && (!t || t.competition_id !== f.c)) return false;
    if (f.t && p.team_id !== f.t) return false;
    if (f.p && p.position !== f.p) return false;
    if (f.w === "watch" && !p.watch) return false;
    if (f.w === "unseen" && observations.some((o) => o.player_id === p.id)) return false;
    return true;
  });
  if (f.s === "overall") list = [...list].sort((a, b) => (profile(b, observations).overall ?? -1) - (profile(a, observations).overall ?? -1));
  if (f.s === "recent") {
    const last = (p) => observations.filter((o) => o.player_id === p.id).map((o) => o.date || "").sort().at(-1) || "";
    list = [...list].sort((a, b) => last(b).localeCompare(last(a)));
  }
  return { f, set, list };
}

export function PlayerFilters({ f, set }) {
  const { competitions, teams } = useData();
  return (
    <div className="grid4">
      <label className="f" style={{ gridColumn: "span 2" }}>Search by name
        <input type="search" value={f.q} onChange={set("q")} placeholder="e.g. Zakaria" /></label>
      <label className="f">Competition
        <select value={f.c} onChange={set("c")}><option value="">All</option>{competitions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="f">Team
        <select value={f.t} onChange={set("t")}><option value="">All</option>{teams.filter((t) => !f.c || t.competition_id === f.c).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="f">Position
        <select value={f.p} onChange={set("p")}><option value="">All</option>{POSITIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="f">Sort
        <select value={f.s} onChange={set("s")}><option value="name">Name</option><option value="overall">Overall average</option><option value="recent">Last seen</option></select></label>
      <label className="f">Show
        <select value={f.w} onChange={set("w")}><option value="">Everyone</option><option value="watch">Watchlist only</option><option value="unseen">Not seen yet</option></select></label>
    </div>
  );
}

export const posName = (k) => POS_NAME[k] || k || "";
export { isNum };
