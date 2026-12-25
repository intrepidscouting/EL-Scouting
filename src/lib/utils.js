import { Capacitor } from "@capacitor/core";

export const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
export const f1 = (x) => (x == null ? "–" : x.toFixed(1));
export const today = () => new Date().toISOString().slice(0, 10);
export const isNum = (v) => typeof v === "number" && v >= 1 && v <= 5;
export const round = (x) => Math.max(1, Math.min(5, Math.round(x)));
export const scoreColor = (x) => (x == null ? "" : `var(--s${round(x)})`);
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export const an = (w) => (/^[aeiou]/i.test(w) ? "an" : "a");
export const newId = () =>
  crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));

export function age(dob) {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d)) return null;
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a >= 0 && a < 80 ? a : null;
}
export function fmtDate(s) {
  if (!s) return "";
  const d = new Date(s + "T12:00:00");
  return isNaN(d) ? s : d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
export function pron(p) {
  const t = (p && p.pronoun) || "he";
  if (t === "she") return { s: "she", o: "her", p: "her", is: "she's" };
  if (t === "they") return { s: "they", o: "them", p: "their", is: "they're" };
  return { s: "he", o: "him", p: "his", is: "he's" };
}
export function lsGet(k, d) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }
}
export function lsSet(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked */ }
}
export function lsDel(k) {
  try { localStorage.removeItem(k); } catch { /* ignore */ }
}
export const isNativeApp = () => Capacitor.isNativePlatform();

const blobToBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});

/** In the phone app, writes the file and opens the share sheet (save to Files, WhatsApp, email…). */
async function shareNative(filename, base64) {
  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  const { Share } = await import("@capacitor/share");
  const res = await Filesystem.writeFile({ path: filename, data: base64, directory: Directory.Cache });
  try { await Share.share({ title: filename, url: res.uri, dialogTitle: filename }); }
  catch (e) { if (!/cancel/i.test(String(e?.message || e))) throw e; }
}

export async function downloadFile(filename, data, type = "text/plain") {
  const blob = new Blob([data], { type });
  if (isNativeApp()) return shareNative(filename, await blobToBase64(blob));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/** Opens a file bundled with the app (e.g. the phrase bank PDF). */
export async function openBundledFile(path, filename) {
  if (!isNativeApp()) { window.open(path, "_blank", "noopener"); return; }
  const blob = await (await fetch(path)).blob();
  await shareNative(filename, await blobToBase64(blob));
}

/* ---------- sending reports ---------- */

/** Report text for email: markdown symbols removed, headings in capitals. */
export function toPlainText(md) {
  return md
    .replace(/^#{1,6}\s*(.+)$/gm, (_, h) => h.toUpperCase())
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^- /gm, "• ");
}

/** Report text for WhatsApp, which shows *text* as bold. */
export function toWhatsAppText(md) {
  return md
    .replace(/^#{1,6}\s*(.+)$/gm, "*$1*")
    .replace(/\*\*(.+?)\*\*/g, "*$1*")
    .replace(/\*\*+/g, "*")
    .replace(/^- /gm, "• ");
}

export const whatsappLink = (text) => `https://wa.me/?text=${encodeURIComponent(text)}`;
export const emailLink = (subject, body, to = "") =>
  `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

/** Opens the phone's share menu (WhatsApp, Mail, Messages, Notes…). Returns false if this browser has none. */
export async function shareText(title, text) {
  try {
    if (isNativeApp()) {
      const { Share } = await import("@capacitor/share");
      await Share.share({ title, text, dialogTitle: title });
      return true;
    }
    if (navigator.share) { await navigator.share({ title, text }); return true; }
  } catch (e) {
    if (/cancel|abort/i.test(String(e?.name || e?.message || e))) return true;
    throw e;
  }
  return false;
}
