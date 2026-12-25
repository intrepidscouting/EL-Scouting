// Offline-first data layer.
// - Everything is kept in a copy on the device (localStorage), so the app works with no signal.
// - Every change goes into an "outbox" and is sent to Supabase as soon as there's a connection.
// - When online, the app reloads your data from Supabase so every device stays in step.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./supabase";
import { lsGet, lsSet } from "./utils";

export const TABLES = ["competitions", "teams", "players", "observations", "reports"];
const COLUMNS = {
  competitions: ["id", "user_id", "name", "country", "season", "age_group", "tier", "created_at", "updated_at"],
  teams: ["id", "user_id", "name", "competition_id", "created_at", "updated_at"],
  players: ["id", "user_id", "team_id", "name", "number", "position", "dob", "nationality", "height", "foot", "build", "pronoun", "maturity", "info", "watch", "source", "created_at", "updated_at"],
  observations: ["id", "user_id", "player_id", "competition_id", "date", "opponent", "mode", "position", "minutes", "quick", "ratings", "headline", "notes", "current_level", "potential", "created_at", "updated_at"],
  reports: ["id", "user_id", "player_id", "format", "text", "recommendation", "suggested", "override_reason", "created_at", "updated_at"],
};
const NULL_IF_EMPTY = ["dob", "date", "minutes", "competition_id", "team_id", "current_level", "potential"];

function clean(table, row, userId) {
  const out = {};
  for (const c of COLUMNS[table]) if (row[c] !== undefined) out[c] = row[c];
  for (const c of NULL_IF_EMPTY) if (out[c] === "") out[c] = null;
  if (out.minutes != null) out.minutes = Number(out.minutes) || null;
  out.user_id = userId;
  const now = new Date().toISOString();
  out.created_at = out.created_at || now;
  out.updated_at = now;
  return out;
}
const emptyDb = () => Object.fromEntries(TABLES.map((t) => [t, {}]));
const isNetworkError = (e) =>
  !navigator.onLine || /fetch|network|timeout|load failed/i.test(String(e?.message || e || ""));

const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

export function DataProvider({ userId, children }) {
  const cacheKey = `elscouting.cache.${userId}`;
  const outboxKey = `elscouting.outbox.${userId}`;
  const [db, setDb] = useState(() => ({ ...emptyDb(), ...lsGet(cacheKey, {}) }));
  const [outbox, setOutbox] = useState(() => lsGet(outboxKey, []));
  const [online, setOnline] = useState(navigator.onLine);
  const [lastSync, setLastSync] = useState(() => lsGet(`elscouting.lastSync.${userId}`, null));
  const [syncError, setSyncError] = useState(null);
  const outboxRef = useRef(outbox);
  const busy = useRef(false);

  const saveOutbox = (list) => { outboxRef.current = list; setOutbox(list); lsSet(outboxKey, list); };
  useEffect(() => { lsSet(cacheKey, db); }, [db, cacheKey]);

  const applyOutbox = (base) => {
    const next = Object.fromEntries(TABLES.map((t) => [t, { ...base[t] }]));
    for (const e of outboxRef.current) {
      if (e.op === "upsert") next[e.table][e.row.id] = e.row;
      else delete next[e.table][e.id];
    }
    return next;
  };

  const enqueue = (entry) => {
    const list = [...outboxRef.current];
    const key = entry.op === "upsert" ? entry.row.id : entry.id;
    const i = list.findIndex((e) => e.table === entry.table && (e.op === "upsert" ? e.row.id : e.id) === key);
    if (i >= 0) list[i] = entry; else list.push(entry);
    saveOutbox(list);
  };

  const flush = useCallback(async () => {
    if (!supabase || busy.current || !navigator.onLine || !outboxRef.current.length) return;
    busy.current = true;
    try {
      // Parents first so links between records are valid.
      const order = (e) => TABLES.indexOf(e.table) + (e.op === "delete" ? 10 : 0);
      let list = [...outboxRef.current].sort((a, b) => order(a) - order(b));
      while (list.length) {
        const e = list[0];
        const { error } = e.op === "upsert"
          ? await supabase.from(e.table).upsert(e.row)
          : await supabase.from(e.table).delete().eq("id", e.id);
        if (error) {
          if (isNetworkError(error)) break;
          setSyncError(`${e.table}: ${error.message}`);
        }
        list = list.slice(1);
        saveOutbox(outboxRef.current.filter((x) => x !== e));
      }
    } catch (err) {
      if (!isNetworkError(err)) setSyncError(String(err?.message || err));
    } finally {
      busy.current = false;
    }
  }, []);

  const pull = useCallback(async () => {
    if (!supabase || !navigator.onLine) return;
    try {
      const next = emptyDb();
      for (const t of TABLES) {
        let from = 0;
        for (;;) {
          const { data, error } = await supabase.from(t).select("*").range(from, from + 999);
          if (error) throw error;
          for (const r of data) next[t][r.id] = r;
          if (data.length < 1000) break;
          from += 1000;
        }
      }
      setDb(applyOutbox(next));
      const at = new Date().toISOString();
      setLastSync(at); lsSet(`elscouting.lastSync.${userId}`, at);
    } catch (err) {
      if (!isNetworkError(err)) setSyncError(String(err?.message || err));
    }
  }, [userId]);

  const sync = useCallback(async () => { await flush(); await pull(); }, [flush, pull]);

  useEffect(() => {
    sync();
    const on = () => { setOnline(true); sync(); };
    const off = () => setOnline(false);
    const vis = () => { if (document.visibilityState === "visible") sync(); };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    document.addEventListener("visibilitychange", vis);
    const timer = setInterval(() => { if (outboxRef.current.length) flush(); }, 30000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      document.removeEventListener("visibilitychange", vis);
      clearInterval(timer);
    };
  }, [sync, flush]);

  const put = useCallback((table, row) => {
    const r = clean(table, row, userId);
    setDb((d) => ({ ...d, [table]: { ...d[table], [r.id]: r } }));
    enqueue({ op: "upsert", table, row: r });
    flush();
    return r;
  }, [userId, flush]);

  const del = useCallback((table, id) => {
    setDb((d) => {
      const next = { ...d, [table]: { ...d[table] } };
      delete next[table][id];
      // Mirror the database's cascades on the device copy.
      if (table === "players") {
        next.observations = Object.fromEntries(Object.entries(d.observations).filter(([, o]) => o.player_id !== id));
        next.reports = Object.fromEntries(Object.entries(d.reports).filter(([, o]) => o.player_id !== id));
      }
      return next;
    });
    enqueue({ op: "delete", table, id });
    flush();
  }, [flush]);

  const value = useMemo(() => {
    const list = (t, sort) => { const a = Object.values(db[t]); return sort ? a.sort(sort) : a; };
    const byName = (a, b) => (a.name || "").localeCompare(b.name || "");
    const competitions = list("competitions", byName);
    const teams = list("teams", byName);
    const players = list("players", byName);
    const observations = list("observations");
    const reports = list("reports");
    const get = (t, id) => (id ? db[t][id] : undefined);
    const teamOf = (p) => p && get("teams", p.team_id);
    const compOf = (p) => { const t = teamOf(p); return t && get("competitions", t.competition_id); };
    return {
      competitions, teams, players, observations, reports, get, teamOf, compOf, put, del, sync,
      status: { online, pending: outbox.length, lastSync, syncError, clearError: () => setSyncError(null) },
    };
  }, [db, put, del, sync, online, outbox.length, lastSync, syncError]);

  return <DataCtx.Provider value={value}>{children}</DataCtx.Provider>;
}
