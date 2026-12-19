import React, { useMemo, useState } from "react";
import { Badge, BarChart, Shell, Stat, uid, useStore } from "./ui.jsx";

const SLOTS = Array.from({ length: 17 }, (_, i) => `${String(i + 6).padStart(2, "0")}:00`);
const SEED_APP = [
  { id: "ap-1", name: "Water Heater", watts: 2000 },
  { id: "ap-2", name: "Induction Stove", watts: 1800 },
  { id: "ap-3", name: "Electric Kettle", watts: 1500 },
  { id: "ap-4", name: "Hair Dryer", watts: 1200 },
  { id: "ap-5", name: "Iron Box", watts: 1000 }
];
const SEED_BOOK = [
  { id: "b-1", room: "Room 204", applianceId: "ap-1", slot: "07:00", duration: 1 },
  { id: "b-2", room: "Room 208", applianceId: "ap-5", slot: "07:00", duration: 1 },
  { id: "b-3", room: "Room 201", applianceId: "ap-2", slot: "19:00", duration: 1 }
];

function spanSlots(startSlot, duration = 1) {
  const idx = SLOTS.indexOf(startSlot);
  if (idx < 0) return [];
  const res = [];
  for (let i = 0; i < Math.max(1, Number(duration) || 1); i++) {
    if (idx + i < SLOTS.length) res.push(SLOTS[idx + i]);
  }
  return res;
}

export default function App() {
  const [appliances, setAppliances] = useStore("shore_loadshare_app_v3", SEED_APP);
  const [bookings, setBookings] = useStore("shore_loadshare_book_v3", SEED_BOOK);
  const [waitlist, setWaitlist] = useStore("shore_loadshare_wait_v3", []);
  const [outages, setOutages] = useStore("shore_loadshare_out_v3", []);
  const [limit, setLimit] = useStore("shore_loadshare_lim_v3", 3000);
  const [quota, setQuota] = useStore("shore_loadshare_quota_v3", 3);
  const [rate, setRate] = useStore("shore_loadshare_rate_v3", 8);

  const [room, setRoom] = useState("Room 205");
  const [appId, setAppId] = useState(SEED_APP[0].id);
  const [slot, setSlot] = useState("07:00");
  const [dur, setDur] = useState(1);
  const [msg, setMsg] = useState(null);
  const [alts, setAlts] = useState([]);
  const [newName, setNewName] = useState("");
  const [newW, setNewW] = useState(1000);

  const byId = Object.fromEntries(appliances.map((a) => [a.id, a]));
  const loadFor = (s, list = bookings) => list
    .filter((b) => spanSlots(b.slot, b.duration || 1).includes(s))
    .reduce((sum, b) => sum + (byId[b.applianceId]?.watts || 0), 0);

  const chartData = useMemo(() => SLOTS.map((s) => ({ label: s.slice(0, 2), value: outages.includes(s) ? 0 : loadFor(s) })), [bookings, appliances, outages]);
  const totalKwh = bookings.reduce((s, b) => s + ((byId[b.applianceId]?.watts || 0) * (b.duration || 1)) / 1000, 0);
  const estCost = totalKwh * Number(rate || 0);

  const fitsWindow = (startSlot, watts, duration, list = bookings, outList = outages) => {
    const win = spanSlots(startSlot, duration);
    if (win.length < duration) return false;
    return win.every((s) => !outList.includes(s) && loadFor(s, list) + watts <= Number(limit));
  };

  const bookSlot = (targetSlot = slot) => {
    const ap = byId[appId];
    const d = Math.max(1, Number(dur) || 1);
    if (!ap || !room.trim()) return;
    const win = spanSlots(targetSlot, d);
    if (win.length < d) return setMsg({ tone: "bad", text: "Booking window runs past 22:00." });
    if (win.some((s) => outages.includes(s))) return setMsg({ tone: "bad", text: `Window includes an outage slot. Pick another time.` });
    const rCount = bookings.filter((b) => b.room.toLowerCase() === room.trim().toLowerCase()).length;
    if (rCount >= Number(quota)) return setMsg({ tone: "warn", text: `Fair-use quota reached: ${room} already holds ${rCount}/${quota} daily slots.` });

    if (!fitsWindow(targetSlot, ap.watts, d)) {
      const suggestions = SLOTS
        .filter((s) => s !== targetSlot && fitsWindow(s, ap.watts, d))
        .map((s) => ({ slot: s, free: Math.min(...spanSlots(s, d).map((h) => Number(limit) - loadFor(h))) }))
        .sort((a, b) => b.free - a.free)
        .slice(0, 4);
      setAlts(suggestions);
      return setMsg({ tone: "bad", text: `Overload blocked! ${ap.name} (${ap.watts}W for ${d}h) exceeds ${limit}W at ${targetSlot}.` });
    }
    setBookings((all) => [...all, { id: uid("b"), room: room.trim(), applianceId: ap.id, slot: targetSlot, duration: d }]);
    setAlts([]);
    setMsg({ tone: "ok", text: `Booked ${ap.name} (${room}) at ${targetSlot} for ${d}h.` });
  };

  const simulateOutage = (outSlot) => {
    const nextOut = outages.includes(outSlot) ? outages : [...outages, outSlot];
    setOutages(nextOut);
    const affected = bookings.filter((b) => spanSlots(b.slot, b.duration || 1).includes(outSlot));
    if (!affected.length) return setMsg({ tone: "info", text: `Marked ${outSlot} as outage (no bookings affected).` });
    let temp = bookings.filter((b) => !spanSlots(b.slot, b.duration || 1).includes(outSlot));
    const moved = [];
    const dropped = [];
    for (const b of affected) {
      const w = byId[b.applianceId]?.watts || 0;
      const target = SLOTS.find((s) => fitsWindow(s, w, b.duration || 1, temp, nextOut));
      if (target) { temp.push({ ...b, slot: target }); moved.push(`${b.room} -> ${target}`); }
      else dropped.push(b);
    }
    setBookings(temp);
    if (dropped.length) setWaitlist((wl) => [...wl, ...dropped.map((x) => ({ id: uid("w"), room: x.room, applianceId: x.applianceId, slot: outSlot, duration: x.duration || 1 }))]);
    setMsg({ tone: "warn", text: `Outage at ${outSlot}: rescheduled ${moved.length} (${moved.join(", ") || "none"}), waitlisted ${dropped.length}.` });
  };

  const deleteAppliance = (id) => {
    if (bookings.some((b) => b.applianceId === id)) return setMsg({ tone: "bad", text: "Cancel active bookings using this appliance before deleting." });
    setAppliances((all) => all.filter((a) => a.id !== id));
    if (appId === id) setAppId(appliances.find((a) => a.id !== id)?.id || "");
  };

  const promoteWait = (w) => {
    const ap = byId[w.applianceId];
    if (!ap) return;
    const target = SLOTS.find((s) => fitsWindow(s, ap.watts, w.duration || 1));
    if (!target) return setMsg({ tone: "bad", text: "No spare capacity for this waitlist item." });
    setBookings((all) => [...all, { id: uid("b"), room: w.room, applianceId: w.applianceId, slot: target, duration: w.duration || 1 }]);
    setWaitlist((all) => all.filter((x) => x.id !== w.id));
    setMsg({ tone: "ok", text: `Promoted ${w.room} (${ap.name}) to ${target}.` });
  };

  return (
    <Shell title="LoadShare" subtitle="Hostel Shared-Circuit Power Scheduler" repo="loadshare" live="loadshare-xi.vercel.app">
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <Stat label="Circuit Limit" value={`${limit}W`} tone="warn" />
        <Stat label="Est. Energy" value={`${totalKwh.toFixed(2)} kWh`} tone="info" />
        <Stat label="Est. Cost*" value={`Rs ${estCost.toFixed(1)}`} tone="ok" />
        <Stat label="Outage Slots" value={outages.length} tone={outages.length ? "bad" : ""} />
      </div>

      {msg && (
        <div className={`alert ${msg.tone}`}>
          {msg.text}
          {alts.length > 0 && (
            <div className="row" style={{ marginTop: 8 }}>
              <strong>Alternatives:</strong>
              {alts.map((a) => <button key={a.slot} className="sm ok" onClick={() => bookSlot(a.slot)}>{a.slot} ({a.free}W free)</button>)}
              <button className="sm warn" onClick={() => { setWaitlist((wl) => [...wl, { id: uid("w"), room: room.trim(), applianceId: appId, slot, duration: Number(dur) || 1 }]); setMsg({ tone: "info", text: `Waitlisted ${room} for ${slot}.` }); }}>Join Waitlist</button>
            </div>
          )}
        </div>
      )}

      <div className="grid g2" style={{ marginBottom: 14 }}>
        <div className="card col">
          <h2>Book Slot & Outage Rescheduling</h2>
          <div className="row">
            <label>Room<input value={room} onChange={(e) => setRoom(e.target.value)} /></label>
            <label style={{ maxWidth: 105 }}>Limit (W)<input type="number" step="500" value={limit} onChange={(e) => setLimit(Number(e.target.value) || 3000)} /></label>
            <label style={{ maxWidth: 90 }}>Quota<input type="number" min="1" value={quota} onChange={(e) => setQuota(Number(e.target.value) || 1)} /></label>
          </div>
          <div className="row">
            <label>Appliance<select value={appId} onChange={(e) => setAppId(e.target.value)}>{appliances.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.watts}W)</option>)}</select></label>
            <label style={{ maxWidth: 105 }}>Slot<select value={slot} onChange={(e) => setSlot(e.target.value)}>{SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
            <label style={{ maxWidth: 80 }}>Hrs<select value={dur} onChange={(e) => setDur(Number(e.target.value))}><option value={1}>1h</option><option value={2}>2h</option></select></label>
            <label style={{ maxWidth: 90 }}>Rs/kWh<input type="number" min="1" value={rate} onChange={(e) => setRate(Number(e.target.value) || 8)} /></label>
          </div>
          <div className="row">
            <button className="pri" onClick={() => bookSlot(slot)}>Check Load & Book</button>
            <button className="warn" onClick={() => simulateOutage(slot)}>Outage & Reschedule {slot}</button>
            {outages.length > 0 && <button onClick={() => setOutages([])}>Clear Outages</button>}
          </div>
        </div>

        <div className="card col">
          <h2>Appliance Catalog (Add / Edit W / Delete)</h2>
          <div className="col" style={{ maxHeight: 165, overflowY: "auto", gap: 6 }}>
            {appliances.map((a) => (
              <div key={a.id} className="row" style={{ justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", paddingBottom: 4 }}>
                <span style={{ fontSize: "0.84rem" }}><strong>{a.name}</strong></span>
                <div className="row">
                  <input type="number" style={{ width: 85, padding: "4px 6px" }} value={a.watts} onChange={(e) => setAppliances((all) => all.map((x) => (x.id === a.id ? { ...x, watts: Math.max(50, Number(e.target.value) || 50) } : x)))} />
                  <button className="sm bad" onClick={() => deleteAppliance(a.id)}>Del</button>
                </div>
              </div>
            ))}
          </div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (!newName.trim()) return; const id = uid("ap"); setAppliances((a) => [...a, { id, name: newName.trim(), watts: Math.max(50, Number(newW) || 500) }]); if (!appId) setAppId(id); setNewName(""); }}>
            <input placeholder="New appliance" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <input type="number" style={{ maxWidth: 95 }} value={newW} onChange={(e) => setNewW(e.target.value)} />
            <button type="submit">Add</button>
          </form>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Circuit Load Over Time (Watts per Hour)</h2>
        <BarChart data={chartData} limit={Number(limit)} unit="W" />
        <div className="muted">*Illustrative energy cost based on user-entered Rs/kWh and booking durations.</div>
      </div>

      <div className="grid g2">
        <div className="card tbl-wrap">
          <h2>Scheduled Bookings</h2>
          <table>
            <thead><tr><th>Slot</th><th>Room</th><th>Appliance</th><th>Dur</th><th>W</th><th>Action</th></tr></thead>
            <tbody>{[...bookings].sort((a, b) => a.slot.localeCompare(b.slot)).map((b) => <tr key={b.id}><td><strong>{b.slot}</strong></td><td>{b.room}</td><td>{byId[b.applianceId]?.name}</td><td>{b.duration || 1}h</td><td>{byId[b.applianceId]?.watts}W</td><td><button className="sm bad" onClick={() => { setBookings((all) => all.filter((x) => x.id !== b.id)); setMsg({ tone: "ok", text: `Released ${b.slot} for ${b.room}.` }); }}>Cancel</button></td></tr>)}</tbody>
          </table>
        </div>
        <div className="card tbl-wrap">
          <h2>Waiting List ({waitlist.length})</h2>
          <table>
            <thead><tr><th>Room</th><th>Appliance</th><th>Slot / Dur</th><th>Action</th></tr></thead>
            <tbody>
              {waitlist.map((w) => <tr key={w.id}><td>{w.room}</td><td>{byId[w.applianceId]?.name}</td><td>{w.slot} ({w.duration || 1}h)</td><td><button className="sm ok" onClick={() => promoteWait(w)}>Auto-Assign</button></td></tr>)}
              {!waitlist.length && <tr><td colSpan="4" className="muted">Waitlist is empty.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </Shell>
  );
}