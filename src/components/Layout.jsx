import { Link, Outlet, useLocation } from "react-router-dom";
import { useData } from "../lib/data";
import { Toaster } from "./ui";

const NAV = [
  ["/", "Home", <path key="h" d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />],
  ["/players", "Players", <g key="p"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></g>],
  ["/observe", "Observe", <g key="o"><circle cx="12" cy="12" r="9" /><path d="M12 7v10M7 12h10" /></g>],
  ["/competitions", "Leagues", <g key="l"><path d="M7 4h10v4a5 5 0 0 1-10 0z" /><path d="M12 13v4M8 21h8M5 5H3v2a3 3 0 0 0 4 3M19 5h2v2a3 3 0 0 1-4 3" /></g>],
  ["/import", "Import", <g key="i"><path d="M12 3v12M7 10l5 5 5-5" /><path d="M4 17v3h16v-3" /></g>],
];

function section(pathname) {
  if (pathname.startsWith("/observations") || pathname.startsWith("/observe")) return "/observe";
  if (pathname.startsWith("/players")) return "/players";
  if (pathname.startsWith("/competitions") || pathname.startsWith("/teams")) return "/competitions";
  if (pathname.startsWith("/import")) return "/import";
  if (pathname.startsWith("/data")) return "/data";
  return "/";
}

export default function Layout() {
  const { status, sync } = useData();
  const cur = section(useLocation().pathname);
  const syncText = !status.online
    ? status.pending ? `Offline · ${status.pending} to sync` : "Offline · saved on this device"
    : status.pending ? `${status.pending} waiting to sync` : "● Synced";
  return (
    <>
      <header className="top"><div className="wrap">
        <Link className="brand" to="/" aria-label="elscouting home" style={{ textDecoration: "none" }}><i />elscouting</Link>
        <nav className="topnav">
          {NAV.map(([to, label]) => <Link key={to} to={to} aria-current={cur === to ? "page" : undefined}>{label}</Link>)}
          <Link to="/data" aria-current={cur === "/data" ? "page" : undefined}>Data</Link>
        </nav>
        <span className="sync">{status.online ? <button onClick={sync} title="Sync now">{syncText}</button> : syncText}</span>
      </div></header>
      {!status.online && <div className="offline-banner">No internet. Keep working: everything is saved on this device and syncs when you're back online.</div>}
      <main className="wrap"><Outlet /></main>
      <nav className="tabbar">
        {NAV.map(([to, label, icon]) => (
          <Link key={to} to={to} aria-current={cur === to ? "page" : undefined}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>{label}
          </Link>
        ))}
      </nav>
      <Toaster />
    </>
  );
}
