import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useData } from "../lib/data";
import { HEADLINES, PHASES, POSITIONS } from "../lib/constants";
import { attrsFor, obsOverall } from "../lib/scoring";
import { isNum, lsDel, lsGet, lsSet, newId, today } from "../lib/utils";
import { BackButton, Confirm, Empty, RateRow, ScoreChip, Seg, toast } from "../components/ui";

const DRAFT = "elscouting.draft";

function blank(p, compId) {
  return { id: newId(), player_id: p.id, date: today(), competition_id: compId || "", opponent: "", mode: "live", position: p.position || "", minutes: "", ratings: {}, headline: {}, notes: [], current_level: null, potential: null, quick: false };
}

export default function Observation() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { get, compOf, teamOf, competitions, put, del } = useData();

  const existing = id ? get("observations", id) : null;
  const player = get("players", existing ? existing.player_id : sp.get("player"));

  const [o, setO] = useState(() => {
    if (existing) return JSON.parse(JSON.stringify(existing));
    if (!player) return null;
    const d = lsGet(DRAFT, null);
    return d && d.player_id === player.id ? d : blank(player, compOf(player)?.id);
  });
  const [restored] = useState(() => !existing && !!o && Object.keys(o.ratings || {}).length > 0);
  const [guide, setGuide] = useState(null);
  const [note, setNote] = useState({ group: "In possession", minute: "", text: "" });
  const [confirm, setConfirm] = useState(false);

  // Keep an unsaved copy on the device so nothing is lost if the phone locks or the tab closes.
  useEffect(() => { if (o && !existing) lsSet(DRAFT, o); }, [o, existing]);

  if (!player || !o) return <Empty>Player not found. Pick one from <b>Observe</b>.</Empty>;
  const update = (patch) => setO((x) => ({ ...x, ...patch }));
  const setRating = (aid, v) => setO((x) => { const r = { ...x.ratings }; if (v == null) delete r[aid]; else r[aid] = v; return { ...x, ratings: r }; });
  const list = attrsFor(o.position);
  const rated = list.filter((a) => o.ratings[a.id] != null).length;

  function addNote() {
    if (!note.text.trim()) return;
    update({ notes: [...o.notes, { group: note.group, minute: note.minute, text: note.text.trim() }] });
    setNote({ ...note, minute: "", text: "" });
  }
  function save() {
    const any = Object.keys(o.ratings).length || Object.values(o.headline).some(isNum) || o.notes.length;
    if (!any) { toast("Rate at least one attribute or add a note first"); return; }
    put("observations", { ...o, headline: Object.fromEntries(Object.entries(o.headline).filter(([, v]) => isNum(v))) });
    lsDel(DRAFT);
    toast(navigator.onLine ? "Observation saved" : "Saved on this device. It will sync when you're online.");
    nav(`/players/${player.id}`, { replace: true });
  }

  return (
    <div className="stack">
      <BackButton />
      <div className="row between">
        <div><div className="eyebrow">{existing ? "Edit observation" : "New observation"}</div><h1>{player.name}</h1><div className="small muted">{teamOf(player)?.name}</div></div>
        <ScoreChip value={obsOverall(o)} />
      </div>
      {restored && <div className="confirm">Picked up your unsaved ratings from last time.
        <button className="btn sm" onClick={() => { lsDel(DRAFT); setO(blank(player, compOf(player)?.id)); }}>Start fresh</button></div>}

      <div className="card stack"><div className="grid3">
        <label className="f">Date<input type="date" value={o.date || ""} onChange={(e) => update({ date: e.target.value })} /></label>
        <label className="f">Opponent<input type="text" value={o.opponent || ""} onChange={(e) => update({ opponent: e.target.value })} placeholder="vs …" /></label>
        <label className="f">Competition<select value={o.competition_id || ""} onChange={(e) => update({ competition_id: e.target.value })}>
          <option value="">–</option>{competitions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="f">Position played<select value={o.position || ""} onChange={(e) => update({ position: e.target.value })}>
          {POSITIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="f">Minutes watched<input type="number" min="0" max="130" value={o.minutes ?? ""} onChange={(e) => update({ minutes: e.target.value })} /></label>
        <div className="f">Watched<Seg label="Watched" value={o.mode === "video" ? "video" : "live"} onChange={(v) => update({ mode: v })} options={[["live", "Live"], ["video", "Video"]]} /></div>
      </div></div>

      <div className="row between">
        <Seg label="Rating sheet" value={o.quick ? "q" : "f"} onChange={(v) => update({ quick: v === "q" })} options={[["f", "Full sheet"], ["q", "Quick mode"]]} />
        {!o.quick && <span className="small muted num">{rated} of {list.length} rated</span>}
      </div>

      {o.quick ? (
        <div className="card stack">
          <div><h3>Quick mode</h3><div className="small muted">One score per phase and per corner. Fill in the full sheet later if you want attribute detail.</div></div>
          {HEADLINES.map((g) => (
            <div key={g} className="stack" style={{ gap: 6 }}><b>{g}</b>
              <RateRow label={g} allowNO={false} value={o.headline[g] ?? null} onChange={(v) => update({ headline: { ...o.headline, [g]: v } })} /></div>
          ))}
        </div>
      ) : (
        <div className="sheet">{PHASES.map((ph) => {
          const as = list.filter((a) => a.phase === ph);
          return (
            <details key={ph} className="phase" open>
              <summary><h3>{ph}</h3><span className="cnt">{as.filter((a) => o.ratings[a.id] != null).length}/{as.length}</span></summary>
              {as.map((a) => {
                const v = o.ratings[a.id] ?? null;
                return (
                  <div key={a.id} className="attr">
                    <div className="nm"><b>{a.name}</b><span className="chip">{a.corner}</span>
                      <button type="button" className="iconbtn" aria-expanded={guide === a.id} aria-label={`What to look for: ${a.name}`} onClick={() => setGuide(guide === a.id ? null : a.id)}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>
                      </button></div>
                    {guide === a.id && <div className="guide"><div><b>Watch:</b> {a.watch}</div><div><b>Looks like a 1:</b> {a.one}</div><div><b>Looks like a 5:</b> {a.five}</div></div>}
                    <RateRow label={a.name} value={v} onChange={(nv) => setRating(a.id, nv)} />
                    {isNum(v) && <div className="line">{a.lines[v]}</div>}
                  </div>
                );
              })}
            </details>
          );
        })}</div>
      )}

      <section className="card stack"><h3>Notes</h3>
        <div className="grid4">
          <label className="f">Tag<select value={note.group} onChange={(e) => setNote({ ...note, group: e.target.value })}>{HEADLINES.map((g) => <option key={g}>{g}</option>)}</select></label>
          <label className="f">Minute<input type="number" min="0" max="130" value={note.minute} onChange={(e) => setNote({ ...note, minute: e.target.value })} /></label>
          <label className="f" style={{ gridColumn: "span 2" }}>Note<input type="text" value={note.text} onChange={(e) => setNote({ ...note, text: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addNote(); } }} placeholder="e.g. drifts to the left, drives at defenders" /></label>
        </div>
        <div><button type="button" className="btn sm" onClick={addNote}>Add note</button></div>
        {o.notes.length > 0 && <div className="list">{o.notes.map((n, i) => (
          <div key={i} className="note"><span className="chip red">{n.group}</span>
            <div className="grow">{n.minute && <b className="num">{n.minute}' </b>}{n.text}</div>
            <button className="iconbtn" aria-label="Delete note" onClick={() => update({ notes: o.notes.filter((_, j) => j !== i) })}>✕</button></div>
        ))}</div>}
      </section>

      <section className="card stack">
        <div><h3>Verdict for this viewing</h3><div className="small muted">Current level = how good now. Potential = how good in 2–3 years.</div></div>
        <div className="stack" style={{ gap: 6 }}><b>Current level</b><RateRow label="Current level" allowNO={false} value={o.current_level ?? null} onChange={(v) => update({ current_level: v })} /></div>
        <div className="stack" style={{ gap: 6 }}><b>Potential</b><RateRow label="Potential" allowNO={false} value={o.potential ?? null} onChange={(v) => update({ potential: v })} /></div>
      </section>

      {confirm && <Confirm text="Delete this observation?" onYes={() => { del("observations", o.id); toast("Observation deleted"); nav(`/players/${player.id}`, { replace: true }); }} onNo={() => setConfirm(false)} />}
      <div className="savebar">
        {existing && <button className="btn ghost" onClick={() => setConfirm(true)}>Delete</button>}
        <button className="btn primary" onClick={save}>Save observation</button>
      </div>
    </div>
  );
}
