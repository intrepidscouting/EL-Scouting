// Calls the two Supabase Edge Functions that talk to Claude (the API key stays on the server).
import { supabase } from "./supabase";

async function call(name, body) {
  if (!navigator.onLine) throw new Error("You're offline. Claude needs an internet connection.");
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = error.message;
    try { const j = await error.context?.json?.(); if (j?.error) msg = j.error; } catch { /* keep message */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
  return data;
}

export const extractPlayers = (body) => call("extract-players", body);
export const polishReport = (prompt) => call("polish-report", { prompt });

const toBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(",")[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});

/** PDFs are sent as they are; images are shrunk to at most 1800 px so uploads stay small. */
export async function fileForClaude(file) {
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    if (file.size > 25 * 1024 * 1024) throw new Error(`${file.name} is over 25 MB. Split it into smaller PDFs.`);
    return { name: file.name, media_type: "application/pdf", data: await toBase64(file) };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const s = Math.min(1, 1800 / Math.max(img.width, img.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.width * s); cv.height = Math.round(img.height * s);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise((r) => cv.toBlob(r, "image/jpeg", 0.85));
    return { name: file.name, media_type: "image/jpeg", data: await toBase64(blob) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
