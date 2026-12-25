import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { obsOverall } from "../lib/scoring";
import { fmtDate } from "../lib/utils";
import { PlayerRow, ScoreChip, Empty } from "../components/ui";

export default function Home() {
  const { competitions, teams, players, observations, get } = useData();
  const recent = [...observations].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.created_at || "").localeCompare(a.created_at || ""));
  const watch = players.filter((p) => p.watch);

  const hero = (
    <section className="hero stack">
      <div>
        <div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</div>
        <h1>Pitchside</h1>
        <p>Rate what you see on the 1–5 scale, tag notes to a phase, and let the averages build the report when you get home.</p>
      </div>
      <div className="row">
        <Link className="btn primary" to="/observe">New observation</Link>
        <Link className="btn" style={{ background: "transparent", color: "#fff", borderColor: "#3a3c6e" }} to="/players">Find a player</Link>
      </div>
    </section>
  );

  if (!players.length && !competitions.length) {
    return (
      <div className="stack">{hero}
        <div className="empty stack"><b>Set up your first competition</b>
          <div>1. Add the competition you're watching, for example a league or a tournament.<br />
            2. Add its teams and players by hand, or import a squad list, tournament booklet or screenshot.<br />
            3. Start an observation and rate a player.</div>
          <div className="row"><Link className="btn primary" to="/competitions">Add a competition</Link><Link className="btn" to="/import">Import players</Link></div>
        </div>
      </div>
    );
  }
  const Stat = ({ v, l }) => <div className="stat"><div className="v num">{v}</div><div className="l">{l}</div></div>;
  return (
    <div className="stack">{hero}
      <div className="stats"><Stat v={competitions.length} l="Competitions" /><Stat v={teams.length} l="Teams" /><Stat v={players.length} l="Players" /><Stat v={observations.length} l="Observations" /></div>
      <div className="grid2 collapse" style={{ alignItems: "start" }}>
        <section className="section">
          <div className="section-head"><h2>Watchlist</h2><span className="small muted">{watch.length} starred</span></div>
          {watch.length ? <div className="list">{watch.map((p) => <PlayerRow key={p.id} p={p} />)}</div>
            : <Empty>Star a player on their profile to keep them here for your next match.</Empty>}
        </section>
        <section className="section">
          <div className="section-head"><h2>Recent observations</h2></div>
          {recent.length ? (
            <div className="list">{recent.slice(0, 8).map((o) => {
              const p = get("players", o.player_id);
              return p && (
                <Link key={o.id} className="item" to={`/observations/${o.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                  <div className="grow"><div className="t">{p.name}</div>
                    <div className="s">{fmtDate(o.date)}{o.opponent ? ` · vs ${o.opponent}` : ""} · {o.mode === "video" ? "Video" : "Live"} · {o.position}</div></div>
                  <ScoreChip value={obsOverall(o)} />
                </Link>
              );
            })}</div>
          ) : <Empty>No observations yet. Start one from <b>New observation</b>.</Empty>}
        </section>
      </div>
    </div>
  );
}
