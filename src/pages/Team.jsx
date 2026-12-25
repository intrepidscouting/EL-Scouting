import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useData } from "../lib/data";
import { POSITIONS } from "../lib/constants";
import { BackButton, Confirm, Empty, PlayerRow, toast } from "../components/ui";

const ORDER = Object.fromEntries(POSITIONS.map(([k], i) => [k, i]));

export default function Team() {
  const { id } = useParams();
  const nav = useNavigate();
  const { get, players, put, del } = useData();
  const [renaming, setRenaming] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const t = get("teams", id);
  if (!t) return <Empty>This team no longer exists.</Empty>;
  const c = get("competitions", t.competition_id);
  const ps = players.filter((p) => p.team_id === id).sort((a, b) => (ORDER[a.position] ?? 99) - (ORDER[b.position] ?? 99) || a.name.localeCompare(b.name));

  return (
    <div className="stack">
      <BackButton to={c ? `/competitions/${c.id}` : "/competitions"} label={c ? c.name : "Competitions"} />
      <div className="row between">
        {renaming != null ? (
          <form className="row grow" onSubmit={(e) => { e.preventDefault(); if (renaming.trim()) { put("teams", { ...t, name: renaming.trim() }); setRenaming(null); } }}>
            <input type="text" value={renaming} onChange={(e) => setRenaming(e.target.value)} aria-label="Team name" style={{ maxWidth: 360 }} autoFocus />
            <button className="btn sm primary">Save</button><button type="button" className="btn sm" onClick={() => setRenaming(null)}>Cancel</button>
          </form>
        ) : <h1>{t.name}</h1>}
        <div className="row">
          {renaming == null && <button className="btn sm" onClick={() => setRenaming(t.name)}>Rename</button>}
          <Link className="btn primary" to={`/players/new?team=${id}`}>Add player</Link>
        </div>
      </div>
      {ps.length ? <div className="list">{ps.map((p) => <PlayerRow key={p.id} p={p} />)}</div> : <Empty>No players in this team yet.</Empty>}
      {confirm
        ? <Confirm text={`Delete ${t.name}? Its players stay in your data without a team.`} onYes={() => { del("teams", id); toast("Team deleted"); nav(c ? `/competitions/${c.id}` : "/competitions"); }} onNo={() => setConfirm(false)} />
        : <div><button className="btn ghost sm" onClick={() => setConfirm(true)}>Delete team</button></div>}
    </div>
  );
}
