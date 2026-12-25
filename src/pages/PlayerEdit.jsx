import { useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useData } from "../lib/data";
import { POSITIONS } from "../lib/constants";
import { newId } from "../lib/utils";
import { BackButton, Confirm, toast } from "../components/ui";

export default function PlayerEdit() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  const then = sp.get("then");
  const nav = useNavigate();
  const { get, competitions, teams, observations, put, del } = useData();
  const existing = id ? get("players", id) : null;
  const [p, setP] = useState(() => existing || { name: "", number: "", team_id: sp.get("team") || "", position: "CM", dob: "", nationality: "", height: "", foot: "", build: "", pronoun: "he", maturity: "", info: "" });
  const [newTeam, setNewTeam] = useState("");
  const [newTeamComp, setNewTeamComp] = useState(competitions[0]?.id || "__new");
  const [newComp, setNewComp] = useState("");
  const [confirm, setConfirm] = useState(false);
  const set = (k) => (e) => setP({ ...p, [k]: e.target.value });
  const creatingTeam = p.team_id === "__new";

  function save(e) {
    e.preventDefault();
    let team_id = p.team_id;
    if (creatingTeam) {
      if (!newTeam.trim()) { toast("Name the new team"); return; }
      let competition_id = newTeamComp;
      if (competition_id === "__new") {
        if (!newComp.trim()) { toast("Name the new competition"); return; }
        competition_id = put("competitions", { id: newId(), name: newComp.trim() }).id;
      }
      team_id = put("teams", { id: newId(), name: newTeam.trim(), competition_id }).id;
    }
    if (!team_id) { toast("Choose a team"); return; }
    const row = put("players", { ...p, id: existing?.id || newId(), name: p.name.trim(), team_id, source: existing?.source || "manual" });
    toast(existing ? "Player updated" : "Player added");
    if (then === "observe") nav(`/observations/new?player=${row.id}`, { replace: true });
    else nav(`/players/${row.id}`, { replace: true });
  }

  return (
    <div className="stack">
      <BackButton />
      <h1>{existing ? "Edit player" : "Add a player"}</h1>
      <form className="card stack" onSubmit={save}>
        <div className="grid3">
          <label className="f" style={{ gridColumn: "span 2" }}>Full name<input type="text" required value={p.name} onChange={set("name")} /></label>
          <label className="f">Shirt number<input type="text" inputMode="numeric" value={p.number || ""} onChange={set("number")} /></label>
          <label className="f">Team
            <select required value={p.team_id || ""} onChange={set("team_id")}>
              <option value="">Choose a team</option>
              {competitions.map((c) => (
                <optgroup key={c.id} label={c.name}>{teams.filter((t) => t.competition_id === c.id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>
              ))}
              {teams.some((t) => !t.competition_id) && <optgroup label="No competition">{teams.filter((t) => !t.competition_id).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</optgroup>}
              <option value="__new">+ New team…</option>
            </select></label>
          {creatingTeam && <label className="f">New team name<input type="text" value={newTeam} onChange={(e) => setNewTeam(e.target.value)} /></label>}
          {creatingTeam && competitions.length > 0 && (
            <label className="f">In competition
              <select value={newTeamComp} onChange={(e) => setNewTeamComp(e.target.value)}>
                {competitions.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}<option value="__new">+ New competition…</option>
              </select></label>
          )}
          {creatingTeam && (newTeamComp === "__new" || !competitions.length) && <label className="f">New competition name<input type="text" value={newComp} onChange={(e) => setNewComp(e.target.value)} /></label>}
          <label className="f">Position<select value={p.position || ""} onChange={set("position")}>{POSITIONS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="f">Date of birth<input type="date" value={p.dob || ""} onChange={set("dob")} /></label>
          <label className="f">Nationality<input type="text" value={p.nationality || ""} onChange={set("nationality")} /></label>
          <label className="f">Height<input type="text" value={p.height || ""} onChange={set("height")} placeholder="5'9 or 1.75 m" /></label>
          <label className="f">Preferred foot<select value={p.foot || ""} onChange={set("foot")}>{["", "Right", "Left", "Both"].map((f) => <option key={f} value={f}>{f || "–"}</option>)}</select></label>
          <label className="f">Build<select value={p.build || ""} onChange={set("build")}>{["", "Slim", "Athletic", "Powerful"].map((f) => <option key={f} value={f}>{f || "–"}</option>)}</select></label>
          <label className="f">Pronoun in reports<select value={p.pronoun || "he"} onChange={set("pronoun")}><option value="he">He</option><option value="she">She</option><option value="they">They</option></select></label>
          <label className="f">Physical maturity (youth)<select value={p.maturity || ""} onChange={set("maturity")}>{["", "Early developer", "On time", "Late developer"].map((f) => <option key={f} value={f}>{f || "–"}</option>)}</select></label>
        </div>
        <label className="f">Background info<textarea style={{ minHeight: 70 }} value={p.info || ""} onChange={set("info")} placeholder="Agent, contract, stats from data sites…" /></label>
        <div className="row">
          <button className="btn primary" type="submit">{existing ? "Save changes" : then === "observe" ? "Add and start observation" : "Add player"}</button>
          {existing && <button className="btn ghost" type="button" onClick={() => setConfirm(true)}>Delete player</button>}
        </div>
        {confirm && <Confirm text={`Delete ${existing.name} and all ${observations.filter((o) => o.player_id === id).length} observations? This can't be undone.`}
          onYes={() => { del("players", id); toast("Player deleted"); nav("/players", { replace: true }); }} onNo={() => setConfirm(false)} />}
      </form>
    </div>
  );
}
