import { useRef, useState } from "react";
import { useData } from "../lib/data";
import { supabase } from "../lib/supabase";
import { exportBackup, readBackup } from "../lib/backup";
import { downloadFile, openBundledFile, today } from "../lib/utils";
import { toast } from "../components/ui";

export default function DataPage({ email }) {
  const d = useData();
  const file = useRef(null);
  const [busy, setBusy] = useState(false);
  const { status } = d;

  async function restore(e) {
    const f = e.target.files[0];
    if (!f) return;
    setBusy(true);
    try {
      const items = readBackup(JSON.parse(await f.text()));
      items.forEach(({ table, row }) => d.put(table, row));
      toast(`Restored ${items.length} records`);
    } catch {
      toast("That file isn't an elscouting backup.");
    }
    setBusy(false);
    e.target.value = "";
  }

  return (
    <div className="stack">
      <h1>Your data</h1>
      <div className="card stack">
        <h3>Account and sync</h3>
        <p style={{ margin: 0 }}>Signed in as <b>{email}</b>. Your data is saved in Supabase and kept on this device, so elscouting works without internet. Changes you make offline sync automatically when you're back online.</p>
        <div className="small muted num">
          {d.competitions.length} competitions · {d.teams.length} teams · {d.players.length} players · {d.observations.length} observations · {d.reports.length} saved reports
        </div>
        <div className="small muted">
          {status.online ? "Online" : "Offline"} · {status.pending ? `${status.pending} changes waiting to sync` : "Nothing waiting to sync"}
          {status.lastSync && ` · last synced ${new Date(status.lastSync).toLocaleString()}`}
        </div>
        {status.syncError && <div className="err">A change couldn't be saved to the server: {status.syncError} <button className="btn sm" onClick={status.clearError}>Dismiss</button></div>}
        <div className="row">
          <button className="btn" onClick={d.sync} disabled={!status.online}>Sync now</button>
          <button className="btn ghost" onClick={() => supabase.auth.signOut()} disabled={!status.online || status.pending > 0}
            title={status.pending ? "Sync your changes first" : ""}>Sign out</button>
        </div>
      </div>
      <div className="card stack">
        <h3>Backup</h3>
        <p style={{ margin: 0 }} className="small muted">Download everything as one file, or restore from a backup. Restoring adds and updates records and never deletes. Backups from the earlier claude.ai and offline versions of elscouting work too.</p>
        <div className="row">
          <button className="btn" onClick={() => downloadFile(`elscouting-backup-${today()}.json`, exportBackup(d), "application/json").catch(() => toast("Couldn't save the backup. Try again."))}>Download backup</button>
          <button className="btn" onClick={() => file.current.click()} disabled={busy}>Restore from backup</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={restore} />
        </div>
      </div>
      <div className="card stack">
        <h3>Phrase bank</h3>
        <p style={{ margin: 0 }} className="small muted">The printable reference with a report line for every attribute at every score.</p>
        <div><button className="btn" onClick={() => openBundledFile("/Scouting_Phrase_Bank.pdf", "Scouting_Phrase_Bank.pdf").catch(() => toast("Couldn't open the phrase bank."))}>Open the phrase bank (PDF)</button></div>
      </div>
    </div>
  );
}
