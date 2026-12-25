import { useState } from "react";
import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { newId } from "../lib/utils";
import { Empty, toast } from "../components/ui";
import CompetitionFields, { blankCompetition } from "../components/CompetitionFields";

export default function Competitions() {
  const { competitions, teams, players, put } = useData();
  const [form, setForm] = useState(blankCompetition);
  const [formKey, setFormKey] = useState(0);

  function add(e) {
    e.preventDefault();
    if (!form.name.trim()) return;
    put("competitions", { id: newId(), ...form, name: form.name.trim() });
    setForm(blankCompetition());
    setFormKey((k) => k + 1);
    toast("Competition added");
  }

  return (
    <div className="stack">
      <h1>Competitions</h1>
      <form className="card stack" onSubmit={add}>
        <h3>Add a competition</h3>
        <CompetitionFields key={formKey} form={form} setForm={setForm} />
        <div><button className="btn primary" type="submit">Add competition</button></div>
      </form>
      {competitions.length ? (
        <div className="list">{competitions.map((c) => {
          const ts = teams.filter((t) => t.competition_id === c.id);
          const n = players.filter((p) => ts.some((t) => t.id === p.team_id)).length;
          return (
            <Link key={c.id} className="item" to={`/competitions/${c.id}`} style={{ color: "inherit", textDecoration: "none" }}>
              <div className="grow"><div className="t">{c.name}</div>
                <div className="s">{[c.country, c.season, c.age_group, c.tier ? `Tier ${c.tier}` : null].filter(Boolean).join(" · ")}</div></div>
              <span className="chip">{ts.length} teams</span><span className="chip">{n} players</span>
            </Link>
          );
        })}</div>
      ) : <Empty>Add the competitions you watch. Teams and players sit inside them, so averages compare like with like.</Empty>}
    </div>
  );
}
