import React, { useEffect, useState } from "react";

const PROTO = "https:";
export const GH_USER = "madhukarri444-hub";

export function useStore(key, fallback) {
  const [state, setState] = useState(() => {
    const init = () => (typeof fallback === "function" ? fallback() : fallback);
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return init();
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : init();
    } catch {
      return init();
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }, [key, state]);
  return [state, setState];
}

export const uid = (p = "id") => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
export const nowTime = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
export const todayIso = () => new Date().toISOString().slice(0, 10);

export function nextMondayDate() {
  const d = new Date();
  const diff = (8 - d.getDay()) % 7 || 7;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function safeUrl(value) {
  try {
    const parsed = new URL(String(value || "").trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export function readSmallImage(file, maxW = 420) {
  return new Promise((resolve) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / Math.max(img.width || 1, 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve("");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.65));
      };
      img.onerror = () => resolve("");
      img.src = String(reader.result || "");
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

export function downloadCsv(filename, rows, blockedKeys = []) {
  if (!rows || !rows.length) return;
  const blocked = new Set(blockedKeys.map((k) => String(k).toLowerCase()));
  const keys = Object.keys(rows[0]).filter((k) => !blocked.has(k.toLowerCase()));
  const esc = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = [keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function downloadIcs(filename, events) {
  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (d) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SHORE5//Madhu//EN"];
  events.forEach((ev, i) => {
    lines.push("BEGIN:VEVENT", `UID:${ev.uid || i}@shore5`, `DTSTART:${fmt(ev.start)}`, `DTEND:${fmt(ev.end)}`, `SUMMARY:${ev.title}`, `DESCRIPTION:${(ev.desc || "").replace(/\n/g, " ")}`, "END:VEVENT");
  });
  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function speakText(text) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text || ""));
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
    return true;
  } catch {
    return false;
  }
}

export function Shell({ title, subtitle, repo, live, children }) {
  const repoDisplay = `github.com/${GH_USER}/${repo}`;
  const profileDisplay = `github.com/${GH_USER}`;
  return (
    <div>
      <div className="rainbow-bar" />
      <header className="topbar">
        <div className="topbar-in">
          <div className="brand">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="row">
            <a className="gh-pill" href={`${PROTO}//${repoDisplay}`} target="_blank" rel="noreferrer">{repoDisplay}</a>
            {live && <span className="badge info">{live}</span>}
          </div>
        </div>
      </header>
      <main className="wrap">{children}</main>
      <footer className="foot">
        <span>SHORE 5th Edition Vibe Coding | Karri Madhusudhanrao</span>
        <div className="row">
          <a href={`${PROTO}//${profileDisplay}`} target="_blank" rel="noreferrer">{profileDisplay}</a>
          <span>|</span>
          <a href={`${PROTO}//${repoDisplay}`} target="_blank" rel="noreferrer">{repoDisplay}</a>
        </div>
      </footer>
    </div>
  );
}

export function Stat({ label, value, tone = "" }) {
  return <div className={`stat ${tone}`}><div className="lbl">{label}</div><div className="val">{value}</div></div>;
}

export function Badge({ text, tone = "" }) {
  return <span className={`badge ${tone}`}>{text}</span>;
}

export function BarChart({ data, limit, unit = "", height = 175 }) {
  const maxVal = Math.max(limit || 0, ...data.map((d) => Number(d.value) || 0), 1);
  const w = Math.max(360, data.length * 44);
  const base = height - 28;
  const usable = base - 16;
  const limitY = limit ? base - (limit / maxVal) * usable : null;
  return (
    <div style={{ overflowX: "auto" }}>
      <svg width="100%" viewBox={`0 0 ${w} ${height}`} style={{ minWidth: Math.min(w, 320), display: "block" }}>
        {data.map((d, i) => {
          const val = Number(d.value) || 0;
          const slotW = w / Math.max(data.length, 1);
          const bw = Math.max(16, slotW - 12);
          const x = i * slotW + 6;
          const bh = (val / maxVal) * usable;
          const over = limit && val > limit;
          return (
            <g key={d.label + i}>
              <rect x={x} y={base - bh} width={bw} height={Math.max(bh, 2)} rx="4" fill={over ? "#dc2626" : d.color || "#4f46e5"} opacity="0.88" />
              <text x={x + bw / 2} y={Math.max(base - bh - 4, 11)} textAnchor="middle" fontSize="10" fill="#334155" fontWeight="600">{val}{unit}</text>
              <text x={x + bw / 2} y={height - 10} textAnchor="middle" fontSize="10" fill="#64748b">{d.label}</text>
            </g>
          );
        })}
        {limitY !== null && (
          <g>
            <line x1="0" x2={w} y1={limitY} y2={limitY} stroke="#dc2626" strokeDasharray="4 4" strokeWidth="1.5" />
            <text x={w - 4} y={Math.max(limitY - 4, 10)} textAnchor="end" fontSize="10" fill="#dc2626" fontWeight="700">Limit {limit}{unit}</text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function MiniQr({ code, label = "Simulated pass" }) {
  const seed = String(code || "SHORE").split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 999983, 7);
  const cells = [];
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const corner = (r < 2 && c < 2) || (r < 2 && c > 4) || (r > 4 && c < 2);
      const on = corner || ((seed + r * 37 + c * 17) % 3 === 0);
      if (on) cells.push(<rect key={`${r}-${c}`} x={c * 6} y={r * 6} width="5" height="5" rx="1" fill="#0f172a" />);
    }
  }
  return (
    <div className="row" style={{ gap: 10 }}>
      <svg width="42" height="42" viewBox="0 0 42 42" style={{ border: "1px solid #e2e8f0", padding: 3, borderRadius: 6, background: "#fff" }}>{cells}</svg>
      <div>
        <div style={{ fontFamily: "ui-monospace, monospace", fontWeight: 700, fontSize: "0.86rem" }}>{code}</div>
        <div className="muted" style={{ fontSize: "0.7rem" }}>{label}</div>
      </div>
    </div>
  );
}