import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { PlayerRow, PlayerFilters, usePlayerFilters, Empty } from "../components/ui";

export default function Players() {
  const { players } = useData();
  const { f, set, list } = usePlayerFilters();
  return (
    <div className="stack">
      <div className="row between"><h1>Players</h1><Link className="btn primary" to="/players/new">Add player</Link></div>
      <PlayerFilters f={f} set={set} />
      {list.length ? (
        <>
          <div className="small muted">{list.length} player{list.length > 1 ? "s" : ""}</div>
          <div className="list">{list.map((p) => <PlayerRow key={p.id} p={p} />)}</div>
        </>
      ) : <Empty>{players.length ? "No players match these filters." : "No players yet. Add one by hand or import a squad list."}</Empty>}
    </div>
  );
}
