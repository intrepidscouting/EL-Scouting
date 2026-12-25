import { useState } from "react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const fn = mode === "signin" ? supabase.auth.signInWithPassword : supabase.auth.signUp;
    const { data, error } = await fn.call(supabase.auth, { email, password });
    setBusy(false);
    if (error) setMsg({ err: true, text: error.message });
    else if (mode === "signup" && !data.session) setMsg({ text: "Check your email and click the link to confirm your account, then sign in." });
  }

  return (
    <main className="wrap">
      <div className="auth stack">
        <div className="brand" style={{ color: "var(--ink)", fontSize: 34 }}><i />elscouting</div>
        <form className="card stack" onSubmit={submit}>
          <h2>{mode === "signin" ? "Sign in" : "Create your account"}</h2>
          <label className="f">Email<input type="text" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="f">Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)}
            style={{ background: "var(--surface)", border: "1.5px solid var(--line)", borderRadius: 8, padding: "9px 11px", minHeight: 42, width: "100%", color: "var(--ink)", fontSize: 15 }} /></label>
          {msg && <div className={msg.err ? "err" : "confirm"}>{msg.text}</div>}
          <button className="btn primary" disabled={busy}>{busy ? "One moment…" : mode === "signin" ? "Sign in" : "Create account"}</button>
          <button type="button" className="btn ghost" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMsg(null); }}>
            {mode === "signin" ? "New here? Create an account" : "Have an account? Sign in"}
          </button>
        </form>
        <p className="small muted"></p>
      </div>
    </main>
  );
}
