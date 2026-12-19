import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
const LIMIT = 3000;
const APPLIANCES = [
  { name: "Kettle", watts: 1500 },
  { name: "Induction", watts: 2000 },
  { name: "Iron Box", watts: 1000 },
  { name: "Hair Dryer", watts: 1200 },
];
const SLOTS = ["06:00-07:00","07:00-08:00","08:00-09:00","18:00-19:00","19:00-20:00","20:00-21:00"];
export default function App() {
  const [bookings, setBookings] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [{ id: 1, room: "B-204", appliance: "Kettle", watts: 1500, slot: "07:00-08:00" }]; } catch { return []; } });
  const [room, setRoom] = useState("A-101");
  const [app, setApp] = useState("Induction");
  const [slot, setSlot] = useState("07:00-08:00");
  const [alert, setAlert] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings)); } catch {} }, [bookings]);
  const slotLoad = (s) => bookings.filter((b) => b.slot === s).reduce((sum, b) => sum + b.watts, 0);
  const book = (e) => {
    e.preventDefault();
    const spec = APPLIANCES.find((a) => a.name === app);
    if (slotLoad(slot) + spec.watts > LIMIT) {
      const alt = SLOTS.find((s) => slotLoad(s) + spec.watts <= LIMIT);
      setAlert(`Overload in ${slot}! Suggested alternative: ${alt || "None available"}.`);
      return;
    }
    setBookings([{ id: Date.now(), room, appliance: spec.name, watts: spec.watts, slot }, ...bookings]);
    setAlert(`Booked ${spec.name} for ${room} at ${slot}.`);
  };
  return (<div className="wrap">
    <header className="between"><div className="row"><div className="logo">LS</div><div><h1 style={{margin:0}}>LoadShare</h1><div className="muted">Hostel Power Scheduling (Cap: {LIMIT}W / slot)</div></div></div>
      <div className="row"><button className="btn" onClick={()=>setBookings([])}>Clear</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    {alert && <div className="card between"><strong>{alert}</strong><button className="btn" onClick={()=>setAlert("")}>?</button></div>}
    <form className="card row" onSubmit={book}>
      <input className="input" placeholder="Room" value={room} onChange={(e)=>setRoom(e.target.value)} />
      <select className="input" value={app} onChange={(e)=>setApp(e.target.value)}>{APPLIANCES.map((a)=><option key={a.name} value={a.name}>{a.name} ({a.watts}W)</option>)}</select>
      <select className="input" value={slot} onChange={(e)=>setSlot(e.target.value)}>{SLOTS.map((s)=><option key={s}>{s}</option>)}</select>
      <button className="btn primary" type="submit">Book Slot</button>
    </form>
    <section className="grid">{SLOTS.map((s)=>{
      const used = slotLoad(s);
      return (<div key={s} className="card"><div className="between"><strong>{s}</strong><span className="pill">{used} / {LIMIT}W</span></div>
        <div className="muted" style={{marginTop:8}}>{bookings.filter((b)=>b.slot===s).map((b)=>`${b.room}: ${b.appliance}`).join(" ? ") || "Open"}</div>
      </div>);
    })}</section>
    <footer className="footer between"><span>LoadShare ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}