import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useData } from "../lib/data";
import { newId } from "../lib/utils";
import { BackButton, Confirm, Empty, toast } from "../components/ui";
import CompetitionFields from "../components/CompetitionFields";

export default function Competition() {
  const { id } = useParams();
  const nav = useNavigate();
  const { get, teams, players, put, del } = useData();
  const [name, setName] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [edit, setEdit] = useState(null);
  const c = get("competitions", id);
  if (!c) return <Empty>This competition no longer exists.</Empty>;
  const ts = teams.filter((t) => t.competition_id === id);

  function addTeam(e) {
    e.preventDefault();
    if (!name.trim()) return;
    put("teams", { id: newId(), name: name.trim(), competition_id: id });
    setName(""); toast("Team added");
  }

  return (
    <div className="stack">
      <BackButton to="/competitions" label="Competitions" />
      <div className="row between">
        <div><div className="eyebrow">{[c.country, c.season, c.age_group].filter(Boolean).join(" · ") || "Competition"}</div><h1>{c.name}</h1></div>
        <div className="row">
          {!edit && <button className="btn" onClick={() => setEdit({ name: c.name || "", country: c.country || "", season: c.season || "", age_group: c.age_group || "", tier: c.tier || "" })}>Edit details</button>}
          <Link className="btn" to={`/import?competition=${id}`}>Import players</Link>
        </div>
      </div>
      {edit && (
        <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (!edit.name.trim()) return; put("competitions", { ...c, ...edit, name: edit.name.trim() }); setEdit(null); toast("Competition updated"); }}>
          <h3>Edit competition</h3>
          <CompetitionFields form={edit} setForm={setEdit} />
          <div className="row"><button className="btn primary" type="submit">Save changes</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
        </form>
      )}
      <form className="card row" onSubmit={addTeam}>
        <label className="f grow">Add a team<input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Team name" /></label>
        <button className="btn primary" type="submit" style={{ alignSelf: "flex-end" }}>Add team</button>
      </form>
      {ts.length ? (
        <div className="list">{ts.map((t) => (
          <Link key={t.id} className="item" to={`/teams/${t.id}`} style={{ color: "inherit", textDecoration: "none" }}>
            <div className="grow t">{t.name}</div><span className="chip">{players.filter((p) => p.team_id === t.id).length} players</span>
          </Link>
        ))}</div>
      ) : <Empty>No teams yet. Add them here, or import a squad list or tournament booklet and the teams are created for you.</Empty>}
      {confirm
        ? <Confirm text={`Delete ${c.name}? Its teams stay in your data but lose their competition.`} onYes={() => { del("competitions", id); toast("Competition deleted"); nav("/competitions"); }} onNo={() => setConfirm(false)} />
        : <div><button className="btn ghost sm" onClick={() => setConfirm(true)}>Delete competition</button></div>}
    </div>
  );
}
