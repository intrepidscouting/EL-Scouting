import { Link, useParams } from "react-router-dom";
import { useData } from "../lib/data";
import { ATTRS, BAND_TEXT, CORNERS, PHASES, POS_NAME } from "../lib/constants";
import { attrsFor, obsOverall, profile } from "../lib/scoring";
import { age, f1, fmtDate, scoreColor } from "../lib/utils";
import { BackButton, Band, Empty, ScoreChip, toast } from "../components/ui";

function Bar({ label, v }) {
  return (
    <div className="bar"><span>{label}</span>
      <div className="track"><div className="fill" style={{ width: `${v == null ? 0 : (v / 5) * 100}%`, background: scoreColor(v) }} /></div>
      <span className="v">{f1(v)}</span></div>
  );
}

export default function Player() {
  const { id } = useParams();
  const { get, teamOf, compOf, observations, put } = useData();
  const p = get("players", id);
  if (!p) return <Empty>This player no longer exists.</Empty>;
  const pr = profile(p, observations), t = teamOf(p), c = compOf(p), a = age(p.dob);
  const base = attrsFor(p.position);
  const list = base.concat(ATTRS.filter((x) => pr.attr[x.id] && !base.includes(x)));
  const trendTxt = { up: "↑ Improving", down: "↓ Dipping", flat: "→ Steady" }[pr.trend] || "–";

  return (
    <div className="stack">
      <BackButton />
      <div className="phead">
        <div className="shirt">{p.number || p.position || "?"}</div>
        <div className="grow">
          <div className="eyebrow">{[POS_NAME[p.position], t?.name, c?.name].filter(Boolean).join(" · ")}</div>
          <h1>{p.name}</h1>
          <div className="small muted">{[a != null ? `${a} yrs` : null, p.dob ? fmtDate(p.dob) : null, p.nationality, p.height, p.foot ? `${p.foot}-footed` : null, p.build, p.maturity].filter(Boolean).join(" · ") || "No profile details yet"}</div>
        </div>
        <div className="row">
          <button className={`iconbtn ${p.watch ? "star" : ""}`} aria-label={p.watch ? "Remove from watchlist" : "Add to watchlist"} title="Watchlist"
            onClick={() => { put("players", { ...p, watch: !p.watch }); toast(p.watch ? "Removed from watchlist" : "Added to watchlist"); }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill={p.watch ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.5 6.5 20.4l1-6.3L3 9.7l6.2-.9z" /></svg>
          </button>
          <Link className="btn sm" to={`/players/${id}/edit`}>Edit</Link>
        </div>
      </div>
      <div className="row">
        <Link className="btn primary" to={`/observations/new?player=${id}`}>New observation</Link>
        {pr.n ? <Link className="btn dark" to={`/players/${id}/report`}>Write report</Link> : <button className="btn dark" disabled>Write report</button>}
      </div>

      {pr.n ? (
        <>
          <div className="stats">
            <div className="stat"><div className="v num">{f1(pr.overall)}</div><div className="l">Overall</div></div>
            <div className="stat"><div className="v">{pr.band ? <Band band={pr.band} big /> : "–"}</div><div className="l">{pr.band ? BAND_TEXT[pr.band].slice(4) : "Recommendation"}</div></div>
            <div className="stat"><div className="v num">{pr.n}</div><div className="l">Viewings · {pr.live} live, {pr.video} video</div></div>
            <div className="stat"><div className="v" style={{ fontSize: 22 }}>{pr.confidence}</div><div className="l">Confidence · {trendTxt}{pr.range ? ` · range ${f1(pr.range[0])}–${f1(pr.range[1])}` : ""}</div></div>
          </div>
          <div className="grid2 collapse">
            <section className="card section"><h3>Four corners</h3><div className="bars">{CORNERS.map((g) => <Bar key={g} label={g} v={pr.corners[g]} />)}</div></section>
            <section className="card section"><h3>Phases of play</h3><div className="bars">{PHASES.map((g) => <Bar key={g} label={g} v={pr.phases[g]} />)}</div>
              <div className="small muted">Current level {f1(pr.current)} · Potential {f1(pr.potential)}</div></section>
          </div>
          <section className="section">
            <div className="section-head"><h2>Attributes</h2><span className="small muted">Average across viewings · N/O = not observed</span></div>
            <div className="tbl-wrap"><table>
              <thead><tr><th>Attribute</th><th>Corner</th><th>Average</th><th>Seen</th></tr></thead>
              <tbody>{PHASES.map((ph) => {
                const as = list.filter((x) => x.phase === ph);
                if (!as.length) return null;
                return [
                  <tr key={ph} className="grp"><td colSpan={4}>{ph}</td></tr>,
                  ...as.map((x) => {
                    const s = pr.attr[x.id];
                    const arrow = s?.trend ? (s.trend.d >= 0.5 ? "↑" : s.trend.d <= -0.5 ? "↓" : "") : "";
                    return <tr key={x.id}><td>{x.name}</td><td className="muted small">{x.corner}</td><td><ScoreChip value={s ? s.avg : null} /></td><td className="muted small num">{s ? `${s.n}× ${arrow}` : "N/O"}</td></tr>;
                  }),
                ];
              })}</tbody>
            </table></div>
          </section>
          <section className="section">
            <div className="section-head"><h2>Observations</h2></div>
            <div className="list">{[...pr.obs].reverse().map((o) => (
              <Link key={o.id} className="item" to={`/observations/${o.id}`} style={{ color: "inherit", textDecoration: "none" }}>
                <div className="grow"><div className="t">{fmtDate(o.date)}{o.opponent ? ` · vs ${o.opponent}` : ""}</div>
                  <div className="s">{o.mode === "video" ? "Video" : "Live"} · {POS_NAME[o.position] || o.position || ""}{o.minutes ? ` · ${o.minutes} min` : ""} · {(o.notes || []).length} notes{o.quick ? " · quick mode" : ""}</div></div>
                <ScoreChip value={obsOverall(o)} />
              </Link>
            ))}</div>
          </section>
        </>
      ) : <Empty>Not observed yet. Start an observation to see averages here.</Empty>}
      {p.info && <section className="card"><h3>Background info</h3><p className="small" style={{ whiteSpace: "pre-wrap", margin: "8px 0 0" }}>{p.info}</p></section>}
    </div>
  );
}
