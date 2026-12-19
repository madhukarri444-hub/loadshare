import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SLOTS = ["06:00-08:00", "08:00-10:00", "18:00-20:00", "20:00-22:00"];
const CAP = 3000;
const SEED = [
  { id: 1, room: "B2-104", appliance: "Iron Box", watts: 1200, slot: "06:00-08:00" },
  { id: 2, room: "B2-109", appliance: "Kettle", watts: 1500, slot: "06:00-08:00" },
];
export default function App() {
  const [bookings, setBookings] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [room, setRoom] = useState(""); const [appliance, setAppliance] = useState(""); const [watts, setWatts] = useState(1200); const [slot, setSlot] = useState(SLOTS[0]); const [msg, setMsg] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); } catch {} }, [bookings]);
  const slotLoad = (s) => bookings.filter((b) => b.slot === s).reduce((sum, b) => sum + b.watts, 0);
  const book = (e) => {
    e.preventDefault(); const w = Number(watts);
    if (!room.trim() || !appliance.trim() || !w) return;
    if (slotLoad(slot) + w > CAP) {
      const alt = SLOTS.find((s) => slotLoad(s) + w <= CAP);
      setMsg(alt ? ("Overload in " + slot + "! Suggested safe slot: " + alt + ".") : ("Overload in " + slot + " and no slot has " + w + "W free."));
      return;
    }
    setBookings([{ id: Date.now(), room: room.trim(), appliance: appliance.trim(), watts: w, slot }, ...bookings]);
    setRoom(""); setAppliance(""); setMsg("Slot booked safely.");
  };
  const release = (id) => setBookings(bookings.filter((b) => b.id !== id));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">LS</div><div><h1>LoadShare</h1><div className="muted">Hostel Power Slots, Release/Cancel &amp; Overload Guard</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("loadshare.csv", bookings)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={book}><h3>Book Appliance Slot (Max {CAP}W)</h3><div className="grid">
      <input className="input" placeholder="Room" value={room} onChange={(e)=>setRoom(e.target.value)} />
      <input className="input" placeholder="Appliance" value={appliance} onChange={(e)=>setAppliance(e.target.value)} />
      <input className="input" type="number" min="100" value={watts} onChange={(e)=>setWatts(e.target.value)} />
      <select className="input" value={slot} onChange={(e)=>setSlot(e.target.value)}>{SLOTS.map((s)=><option key={s}>{s}</option>)}</select>
      <button className="btn primary" type="submit">Book</button>
    </div>{msg && <div className="muted" style={{marginTop:8}}>{msg}</div>}</form>
    <div className="grid">{SLOTS.map((s)=>{ const load = slotLoad(s); const pct = Math.min(100, Math.round((load/CAP)*100)); return <div key={s} className="kpi"><div className="label">{s}</div><h2>{load}W / {CAP}W</h2><div className="muted">{pct}% capacity</div></div>; })}</div>
    <div className="card"><h3>Active Bookings</h3>{bookings.map((b)=><div key={b.id} className="item between"><div><strong>{b.room}</strong> · {b.appliance} · {b.watts}W · <span className="pill">{b.slot}</span></div><button className="btn danger" onClick={()=>release(b.id)}>Release Slot</button></div>)}</div>
    <footer className="footer"><span>LoadShare · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}
