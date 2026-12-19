import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";
const LIMIT = 3000;
const APPS = [{ name: "Kettle", w: 1500 }, { name: "Induction", w: 2000 }, { name: "Iron Box", w: 1000 }, { name: "Hair Dryer", w: 1200 }, { name: "Water Heater", w: 2200 }];
const SLOTS = ["06:00-07:00","07:00-08:00","08:00-09:00","18:00-19:00","19:00-20:00","20:00-21:00"];
export default function App() {
  const [bookings, setBookings] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [{ id: 1, room: "B-204", appliance: "Kettle", w: 1500, slot: "07:00-08:00" }, { id: 2, room: "B-209", appliance: "Iron Box", w: 1000, slot: "07:00-08:00" }]; } catch { return []; } });
  const [room, setRoom] = useState("A-101");
  const [app, setApp] = useState("Induction");
  const [slot, setSlot] = useState("07:00-08:00");
  const [msg, setMsg] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); } catch {} }, [bookings]);
  const used = (s) => bookings.filter((b) => b.slot === s).reduce((sum, b) => sum + b.w, 0);
  const book = (e) => {
    e.preventDefault(); const spec = APPS.find((a) => a.name === app);
    if (used(slot) + spec.w > LIMIT) {
      const alt = SLOTS.find((s) => used(s) + spec.w <= LIMIT);
      setMsg(`Overload blocked (${used(slot) + spec.w}W > ${LIMIT}W). Recommended open slot: ${alt || "None"}.`); return;
    }
    setBookings([{ id: Date.now(), room, appliance: spec.name, w: spec.w, slot }, ...bookings]);
    setMsg(`Booked ${spec.name} (${spec.w}W) for ${room} in ${slot}.`);
  };
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">LS</div><div><h1>LoadShare</h1><div className="muted">Hostel Power Scheduling &amp; Overload Guard ({LIMIT}W Cap)</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("loadshare.csv", bookings)}>Export CSV</button><button className="btn" onClick={()=>setBookings([])}>Clear</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    {msg && <div className="toast"><strong>{msg}</strong><button className="btn" onClick={()=>setMsg("")}>?</button></div>}
    <form className="card" onSubmit={book}><h3>Book High-Wattage Appliance Slot</h3><div className="grid">
      <input className="input" placeholder="Room number" value={room} onChange={(e)=>setRoom(e.target.value)} />
      <select className="input" value={app} onChange={(e)=>setApp(e.target.value)}>{APPS.map((a)=><option key={a.name} value={a.name}>{a.name} ({a.w}W)</option>)}</select>
      <select className="input" value={slot} onChange={(e)=>setSlot(e.target.value)}>{SLOTS.map((s)=><option key={s}>{s}</option>)}</select>
      <button className="btn primary" type="submit">Reserve Slot</button>
    </div></form>
    <section className="grid">{SLOTS.map((s)=>{
      const u = used(s); const pct = Math.min(100, Math.round((u / LIMIT) * 100));
      return (<div key={s} className="card" style={{marginTop:0}}><div className="between"><strong>{s}</strong><span className={`pill ${pct>=85?"bad":pct>=60?"warn":"ok"}`}>{u} / {LIMIT}W</span></div>
        <div className="bar"><div style={{width:`${pct}%`}} /></div>
        <div className="muted" style={{marginTop:10}}>{bookings.filter((b)=>b.slot===s).map((b)=>`${b.room}: ${b.appliance}`).join(" ? ") || "No active load"}</div>
      </div>);
    })}</section>
    <footer className="footer"><span>LoadShare ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}