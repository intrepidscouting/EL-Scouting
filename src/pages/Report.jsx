import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useData } from "../lib/data";
import { BAND_TEXT } from "../lib/constants";
import { profile } from "../lib/scoring";
import { narrativeReport, polishPrompt, structuredReport } from "../lib/reports";
import { polishReport } from "../lib/claude";
import { downloadFile, emailLink, isNativeApp, newId, shareText, toPlainText, toWhatsAppText, whatsappLink } from "../lib/utils";
import { BackButton, Empty, Seg, toast } from "../components/ui";

export default function Report() {
  const { id } = useParams();
  const data = useData();
  const { get, teamOf, compOf, observations, reports, put, status } = data;
  const p = get("players", id);
  const [fmt, setFmt] = useState("structured");
  const [text, setText] = useState("");
  const [rec, setRec] = useState("");
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);

  const ctx = p && { observations, team: teamOf(p), competition: compOf(p) };
  const saved = p && reports.find((r) => r.player_id === p.id && r.format === fmt);
  const pr = p && profile(p, observations);
  const build = () => (fmt === "structured" ? structuredReport(p, ctx) : narrativeReport(p, ctx));

  useEffect(() => {
    if (!p) return;
    setText(saved ? saved.text || "" : build());
    setRec(saved?.recommendation || pr.band || "");
    setWhy(saved?.override_reason || "");
    // Only reload when the player or the format changes, not on every keystroke.
  }, [id, fmt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!p) return <Empty>Player not found.</Empty>;

  async function polish() {
    setBusy(true);
    try { const r = await polishReport(polishPrompt(p, ctx, fmt, text)); setText(r.text); toast("Draft polished. Check it, then save."); }
    catch (e) { toast(e.message || "Couldn't reach Claude. Your draft is unchanged."); }
    setBusy(false);
  }
  const subject = `Scouting report: ${p?.name || ""}`;
  async function share() {
    try { if (!(await shareText(subject, toPlainText(text)))) toast("This browser has no share menu. Use WhatsApp or Email instead."); }
    catch { toast("Couldn't open the share menu."); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); toast("Copied"); }
    catch { toast("Couldn't copy. Select the text and copy it instead."); }
  }
  function save() {
    if (rec && pr.band && rec !== pr.band && !why.trim()) { toast("Add one line on why you changed the recommendation"); return; }
    put("reports", { id: saved?.id || newId(), created_at: saved?.created_at, player_id: p.id, format: fmt, text, recommendation: rec, suggested: pr.band || "", override_reason: why });
    toast("Report saved");
  }

  return (
    <div className="stack">
      <BackButton to={`/players/${id}`} label={p.name} />
      <div className="row between">
        <div><div className="eyebrow">Scouting report</div><h1>{p.name}</h1></div>
        <Seg label="Format" value={fmt} onChange={setFmt} options={[["structured", "Structured"], ["narrative", "Narrative"]]} />
      </div>
      <div className="small muted">
        {fmt === "structured" ? "Headings, averages and phrase-bank lines, built from every viewing." : "Three paragraphs of flowing prose, no numbers. Built from your strongest and weakest attributes and your tagged notes."}{" "}
        {saved ? `Last saved ${new Date(saved.updated_at).toLocaleString()}.` : "Draft, not saved yet."}
      </div>
      <div className="row">
        <button className="btn sm" onClick={() => setText(build())}>Rebuild draft from ratings</button>
        <button className="btn sm dark" onClick={polish} disabled={busy || !status.online} title={status.online ? "" : "Needs internet"}>{busy ? "Writing…" : "Polish with Claude"}</button>
        <button className="btn sm" onClick={copy}>Copy</button>
        <button className="btn sm" onClick={() => downloadFile(`${p.name.replace(/[^\w\- ]+/g, "")} - ${fmt} report.md`, text, "text/markdown").catch(() => toast("Couldn't save the report file."))}>{isNativeApp() ? "Share .md" : "Download .md"}</button>
      </div>
      <div className="row">
        <span className="small muted" style={{ fontWeight: 600 }}>Send</span>
        <a className="btn sm" href={whatsappLink(toWhatsAppText(text))} target="_blank" rel="noreferrer">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19z" /><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z" /></svg>WhatsApp</a>
        <a className="btn sm" href={emailLink(subject, toPlainText(text))}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>Email</a>
        <button className="btn sm" onClick={share}>Share…</button>
      </div>
      <textarea className="report-text" aria-label="Report text" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="card grid2 collapse">
        <label className="f">Recommendation{pr.band ? ` (suggested: ${pr.band})` : ""}
          <select value={rec} onChange={(e) => setRec(e.target.value)}>
            {["", "A", "B", "C", "D"].map((b) => <option key={b} value={b}>{b ? BAND_TEXT[b] : "–"}</option>)}
          </select></label>
        {rec && pr.band && rec !== pr.band && <label className="f">Why you changed it<input type="text" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="One line" /></label>}
      </div>
      <div className="savebar"><button className="btn primary" onClick={save}>Save report</button></div>
    </div>
  );
}
