import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useData } from "../lib/data";
import { POS_NAME, POSITIONS } from "../lib/constants";
import { extractPlayers, fileForClaude } from "../lib/claude";
import { newId } from "../lib/utils";
import { toast } from "../components/ui";

// Simple list parser for pasted text when you're offline: "9 Zakaria Ajegipina ST"
function parsePasted(text) {
  return text.split(/\n+/).map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l && /[A-Za-zÀ-ÿ]{2,}.*\s.*[A-Za-zÀ-ÿ]{2,}/.test(l) && l.length < 70)
    .map((l) => {
      const m = l.match(/^(\d{1,2})?[\s.\-]*(.+?)(?:\s+(GK|RB|CB|LB|RWB|LWB|DM|CM|AM|RW|LW|ST))?$/i);
      return m ? { name: m[2].trim(), number: m[1] || "", position: (m[3] || "").toUpperCase() } : { name: l };
    });
}

export default function Import() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const { competitions, teams, players, put, status } = useData();
  const [compId, setCompId] = useState(sp.get("competition") || competitions[0]?.id || "__new");
  const [newComp, setNewComp] = useState("");
  const [team, setTeam] = useState("");
  const [files, setFiles] = useState([]);
  const [paste, setPaste] = useState("");
  const [rows, setRows] = useState(null);
  const [busy, setBusy] = useState(null);
  const [err, setErr] = useState(null);

  function normRows(list) {
    return list.filter((r) => r && r.name).map((r) => {
      const pos = String(r.position || "").toUpperCase();
      const row = {
        on: true, name: String(r.name).trim(), team: String(r.team || team || "").trim(), number: String(r.number ?? "").trim(),
        position: POS_NAME[pos] ? pos : "", dob: /^\d{4}-\d{2}-\d{2}$/.test(r.dob || "") ? r.dob : "",
        nationality: String(r.nationality || ""), height: String(r.height || ""),
        foot: ["Right", "Left", "Both"].includes(r.foot) ? r.foot : "", notes: String(r.notes || ""),
      };
      row.dup = players.some((p) => p.name.toLowerCase() === row.name.toLowerCase() && (!row.dob || !p.dob || p.dob === row.dob));
      if (row.dup) row.on = false;
      return row;
    });
  }

  async function read() {
    setErr(null);
    if (compId === "__new" && !newComp.trim()) { setErr("Name the new competition first."); return; }
    if (!files.length && !paste.trim()) { setErr("Choose a file or paste a list."); return; }
    if (!status.online) {
      if (files.length) { setErr("Reading files needs internet. Offline, paste the list as text instead."); return; }
      const r = normRows(parsePasted(paste));
      if (!r.length) setErr("No players found. Paste one player per line, for example: 9 Zakaria Ajegipina ST");
      else setRows(r);
      return;
    }
    try {
      setBusy("Preparing files…");
      const prepared = [];
      for (const f of files) prepared.push(await fileForClaude(f));
      setBusy("Claude is reading the players…");
      const res = await extractPlayers({ text: paste, team, files: prepared });
      const r = normRows(res.players || []);
      if (!r.length) setErr("No players were found. Try a clearer file, or paste the list as text.");
      else setRows(r);
    } catch (e) {
      setErr(e.message || "Couldn't read the file. Try again, or paste the list as text.");
    }
    setBusy(null);
  }

  function save() {
    let cid = compId;
    if (cid === "__new" || !cid) cid = put("competitions", { id: newId(), name: newComp.trim() || "Imported" }).id;
    const teamIds = Object.fromEntries(teams.filter((t) => t.competition_id === cid).map((t) => [t.name.toLowerCase(), t.id]));
    let n = 0;
    for (const r of rows.filter((r) => r.on && r.name.trim())) {
      const tn = (r.team || team || "Unassigned").trim();
      let tid = teamIds[tn.toLowerCase()];
      if (!tid) { tid = put("teams", { id: newId(), name: tn, competition_id: cid }).id; teamIds[tn.toLowerCase()] = tid; }
      put("players", { id: newId(), name: r.name.trim(), team_id: tid, number: r.number, position: r.position || "CM", dob: r.dob, nationality: r.nationality, height: r.height, foot: r.foot, info: r.notes, pronoun: "he", source: "import" });
      n++;
    }
    toast(`${n} players saved`);
    nav(`/competitions/${cid}`);
  }

  const setRow = (i, k, v) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));

  if (rows) {
    return (
      <div className="stack">
        <div className="eyebrow">Import · review</div><h1>Check before saving</h1>
        <div className="small muted">{rows.length} players found. Untick anyone you don't want, fix any field, then save. Rows flagged as possible duplicates start unticked. Pronouns default to "he": change them on the player's page where needed.</div>
        <div className="tbl-wrap review"><table>
          <thead><tr><th></th><th>Name</th><th>Team</th><th>No.</th><th>Pos</th><th>Date of birth</th><th>Nationality</th><th>Height</th><th>Foot</th><th>Info</th></tr></thead>
          <tbody>{rows.map((r, i) => (
            <tr key={i}>
              <td><input type="checkbox" checked={r.on} onChange={(e) => setRow(i, "on", e.target.checked)} aria-label={`Include ${r.name}`} /></td>
              <td><input type="text" value={r.name} onChange={(e) => setRow(i, "name", e.target.value)} style={{ minWidth: 150 }} />{r.dup && <div className="dup">Possible duplicate</div>}</td>
              <td><input type="text" value={r.team} onChange={(e) => setRow(i, "team", e.target.value)} style={{ minWidth: 120 }} /></td>
              <td><input type="text" value={r.number} onChange={(e) => setRow(i, "number", e.target.value)} style={{ width: 52 }} /></td>
              <td><select value={r.position} onChange={(e) => setRow(i, "position", e.target.value)}><option value="" />{POSITIONS.map(([k]) => <option key={k}>{k}</option>)}</select></td>
              <td><input type="date" value={r.dob} onChange={(e) => setRow(i, "dob", e.target.value)} /></td>
              <td><input type="text" value={r.nationality} onChange={(e) => setRow(i, "nationality", e.target.value)} style={{ minWidth: 100 }} /></td>
              <td><input type="text" value={r.height} onChange={(e) => setRow(i, "height", e.target.value)} style={{ width: 76 }} /></td>
              <td><select value={r.foot} onChange={(e) => setRow(i, "foot", e.target.value)}>{["", "Right", "Left", "Both"].map((f) => <option key={f}>{f}</option>)}</select></td>
              <td><input type="text" value={r.notes} onChange={(e) => setRow(i, "notes", e.target.value)} style={{ minWidth: 140 }} /></td>
            </tr>
          ))}</tbody>
        </table></div>
        <div className="savebar">
          <button className="btn ghost" onClick={() => setRows(null)}>Start over</button>
          <button className="btn primary" onClick={save}>Save {rows.filter((r) => r.on).length} players</button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack">
      <div><div className="eyebrow">Import</div><h1>Add players from a document</h1></div>
      <div className="small muted" style={{ maxWidth: "62ch" }}>
        Works with official squad lists, tournament booklets (PDF) and screenshots from data sites. Claude reads the file and you check every row before anything is saved.
        {!status.online && " You're offline: paste a list instead, one player per line."}
      </div>
      <div className="card stack">
        <label className="f">Competition
          <select value={compId} onChange={(e) => setCompId(e.target.value)}>
            {competitions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="__new">+ New competition…</option>
          </select></label>
        {compId === "__new" && <label className="f">New competition name<input type="text" value={newComp} onChange={(e) => setNewComp(e.target.value)} /></label>}
        <label className="f">If the file covers one team only, name it (optional)
          <input type="text" value={team} onChange={(e) => setTeam(e.target.value)} placeholder="Leave empty for booklets with many teams" /></label>
        <label className="f">Files (PDF or images)<input type="file" multiple accept="application/pdf,image/*" onChange={(e) => setFiles([...e.target.files])} disabled={!status.online} /></label>
        <label className="f">Or paste text<textarea value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Paste a squad list, or one player per line, e.g.\n9 Zakaria Ajegipina ST"} /></label>
        {err && <div className="err">{err}</div>}
        <div><button className="btn primary" onClick={read} disabled={!!busy}>{busy || "Read players"}</button></div>
      </div>
    </div>
  );
}
