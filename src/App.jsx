import { useEffect, useState } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { supabase, supabaseConfigured } from "./lib/supabase";
import { DataProvider } from "./lib/data";
import { lsGet, lsSet } from "./lib/utils";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Players from "./pages/Players";
import Observe from "./pages/Observe";
import Competitions from "./pages/Competitions";
import Competition from "./pages/Competition";
import Team from "./pages/Team";
import PlayerEdit from "./pages/PlayerEdit";
import Player from "./pages/Player";
import Observation from "./pages/Observation";
import Report from "./pages/Report";
import Import from "./pages/Import";
import DataPage from "./pages/DataPage";

export default function App() {
  // The last signed-in user is remembered so the app still opens offline.
  const [userId, setUserId] = useState(() => lsGet("elscouting.user", null));
  const [email, setEmail] = useState(() => lsGet("elscouting.email", ""));
  const [checked, setChecked] = useState(!supabaseConfigured);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      const s = data.session;
      if (s) { setUserId(s.user.id); setEmail(s.user.email); lsSet("elscouting.user", s.user.id); lsSet("elscouting.email", s.user.email); }
      else if (navigator.onLine) { setUserId(null); lsSet("elscouting.user", null); }
      setChecked(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (s) { setUserId(s.user.id); setEmail(s.user.email); lsSet("elscouting.user", s.user.id); lsSet("elscouting.email", s.user.email); }
      if (event === "SIGNED_OUT") { setUserId(null); lsSet("elscouting.user", null); }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!supabaseConfigured) {
    return (
      <main className="wrap"><div className="auth card stack">
        <h2>Connect Supabase</h2>
        <p>Copy <code>.env.example</code> to <code>.env</code>, add your Supabase URL and anon key, then restart <code>npm run dev</code>. The README walks you through it.</p>
      </div></main>
    );
  }
  if (!checked && !userId) return <div className="loading">Opening elscouting…</div>;
  if (!userId) return <Login />;

  return (
    <DataProvider userId={userId} key={userId}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/players" element={<Players />} />
          <Route path="/players/new" element={<PlayerEdit />} />
          <Route path="/players/:id" element={<Player />} />
          <Route path="/players/:id/edit" element={<PlayerEdit />} />
          <Route path="/players/:id/report" element={<Report />} />
          <Route path="/observe" element={<Observe />} />
          <Route path="/observations/new" element={<Observation />} />
          <Route path="/observations/:id" element={<Observation />} />
          <Route path="/competitions" element={<Competitions />} />
          <Route path="/competitions/:id" element={<Competition />} />
          <Route path="/teams/:id" element={<Team />} />
          <Route path="/import" element={<Import />} />
          <Route path="/data" element={<DataPage email={email} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}
