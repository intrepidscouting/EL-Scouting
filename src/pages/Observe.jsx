import { Link } from "react-router-dom";
import { useData } from "../lib/data";
import { PlayerRow, PlayerFilters, usePlayerFilters, Empty } from "../components/ui";

export default function Observe() {
  const { players } = useData();
  const { f, set, list } = usePlayerFilters();
  return (
    <div className="stack">
      <div><div className="eyebrow">New observation</div><h1>Who are you watching?</h1></div>
      <PlayerFilters f={f} set={set} />
      {list.length ? (
        <div className="list">{list.slice(0, 60).map((p) => <PlayerRow key={p.id} p={p} to={`/observations/new?player=${p.id}`} />)}</div>
      ) : <Empty>{players.length ? "No players match. " : ""}Not in the list? <b>Add the player</b> and you'll go straight to the rating sheet.</Empty>}
      <div><Link className="btn" to="/players/new?then=observe">Add a new player</Link></div>
    </div>
  );
}
