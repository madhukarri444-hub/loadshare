import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SLOTS = ["06:00-08:00", "08:00-10:00", "18:00-20:00", "20:00-22:00"];
const CAP = 3000;
const APPLIANCES = [
  { name: "Induction Stove", watts: 1800 },
  { name: "Electric Kettle", watts: 1400 },
  { name: "Iron Box", watts: 1200 },
  { name: "Hair Dryer", watts: 1000 },
];
const SEED = [
  { id: 1, appliance: "Iron Box", watts: 1200, slot: "06:00-08:00" },
  { id: 2, appliance: "Electric Kettle", watts: 1400, slot: "06:00-08:00" },
  { id: 3, appliance: "Induction Stove", watts: 1800, slot: "18:00-20:00" },
];
export default function App() {
  const [bookings, setBookings] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [appName, setAppName] = useState(APPLIANCES[0].name); const [slot, setSlot] = useState(SLOTS[0]); const [msg, setMsg] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); } catch {} }, [bookings]);
  const loadOf = (s) => bookings.filter((b)=>b.slot===s).reduce((sum,b)=>sum+b.watts,0);
  const book = (e) => {
    e.preventDefault(); const spec = APPLIANCES.find((a)=>a.name===appName) || APPLIANCES[0];
    if (loadOf(slot) + spec.watts > CAP) {
      const alt = SLOTS.find((s)=>loadOf(s)+spec.watts<=CAP);
      setMsg(alt ? ("Limit exceeded in " + slot + ". Try alternative slot: " + alt) : ("Limit exceeded in " + slot + "; no slot has " + spec.watts + "W free."));
      return;
    }
    setBookings([...bookings, { id: Date.now(), appliance: spec.name, watts: spec.watts, slot }]);
    setMsg("Booked " + spec.name + " in " + slot + ".");
  };
  const release = (id) => setBookings(bookings.filter((b)=>b.id!==id));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">LS</div><div><h1>LoadShare</h1><div className="muted">Hostel Power Scheduling · Max {CAP}W Per Slot</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("loadshare.csv", bookings)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={book}><h3>Book Appliance Slot</h3><div className="grid">
      <select className="input" value={appName} onChange={(e)=>setAppName(e.target.value)}>{APPLIANCES.map((a)=><option key={a.name} value={a.name}>{a.name} ({a.watts}W)</option>)}</select>
      <select className="input" value={slot} onChange={(e)=>setSlot(e.target.value)}>{SLOTS.map((s)=><option key={s}>{s}</option>)}</select>
      <button className="btn primary" type="submit">Book Slot</button>
    </div>{msg && <div className="muted" style={{marginTop:8}}>{msg}</div>}</form>
    <div className="card"><h3>Load Over Time Dashboard</h3><div className="bars">
      {SLOTS.map((s)=>{ const w = loadOf(s); const pct = Math.min(100, Math.round((w/CAP)*100)); return (
        <div key={s} className="barCol"><div className="muted">{w}W</div><div className="bar" style={{height: pct + "%"}} /><div className="muted">{s}</div></div>
      ); })}
    </div></div>
    <div className="card"><h3>Booked Slots (Cancel / Release)</h3>{bookings.map((b)=><div key={b.id} className="item between"><div><strong>{b.appliance}</strong> ({b.watts}W) · <span className="pill">{b.slot}</span></div><button className="btn danger" onClick={()=>release(b.id)}>Release Slot</button></div>)}</div>
    <footer className="footer"><span>LoadShare · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}