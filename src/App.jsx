import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
export default function App(){
  const [items,setItems]=useState(()=>{try{return JSON.parse(localStorage.getItem(STORAGE_KEY))||[]}catch{return[]}});
  const [text,setText]=useState("");
  useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(items))}catch{}},[items]);
  const add=(e)=>{e.preventDefault();if(!text.trim())return;setItems([{id:Date.now(),text:text.trim(),done:false},...items]);setText("");};
  const toggle=(id)=>setItems(items.map(x=>x.id===id?{...x,done:!x.done}:x));
  const del=(id)=>setItems(items.filter(x=>x.id!==id));
  return(<div className="wrap"><header className="between"><div className="row"><div className="logo">LS</div><div><h1 style={{margin:0}}>LoadShare</h1><div className="muted">Hostel Power Scheduling System</div></div></div><div className="row"><button className="btn" onClick={()=>setItems([])}>Clear</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header><form className="card row" onSubmit={add}><input className="input" placeholder="Add LoadShare entry..." value={text} onChange={e=>setText(e.target.value)}/><button className="btn primary" type="submit">+ Add</button></form><section className="grid">{items.map(x=>(<div key={x.id} className="card between"><div><strong style={{textDecoration:x.done?"line-through":"none"}}>{x.text}</strong><div className="muted">{x.done?"Completed":"Active"}</div></div><div className="row"><button className="btn" onClick={()=>toggle(x.id)}>{x.done?"Reopen":"Done"}</button><button className="btn" onClick={()=>del(x.id)}>Delete</button></div></div>))}</section><footer className="footer between"><span>LoadShare ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer></div>);
}
