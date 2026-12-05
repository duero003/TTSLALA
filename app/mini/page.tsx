"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
export default function MiniPage() {
 const router=useRouter(); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
 async function start(level:"mini7"|"mini9") {
  setBusy(true); setError("");
  try { const r=await fetch("/api/puzzle/new",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({level})}); const b=await r.json(); if(!r.ok) throw new Error(b?.error?.message||"Gagal membuat puzzle."); router.push(`/main/${b.sessionId}`); }
  catch(e){setError(e instanceof Error?e.message:"Terjadi kesalahan.");setBusy(false);}
 }
 return <main className="min-h-screen bg-[var(--bg)] p-5 text-[var(--text)]"><div className="mx-auto max-w-2xl"><Link href="/" className="text-sm font-semibold text-[var(--primary)]">← Beranda</Link><h1 className="mt-8 text-3xl font-black">Mode Mini</h1><p className="mt-2 text-[var(--muted)]">Puzzle ringkas untuk dimainkan kapan saja.</p><div className="mt-6 grid gap-3 sm:grid-cols-2">{([{id:"mini7",title:"Mini 7 × 7",desc:"Permainan singkat · 7 kotak per sisi"},{id:"mini9",title:"Mini 9 × 9",desc:"Sedikit lebih menantang · 9 kotak per sisi"}] as const).map(x=><button key={x.id} disabled={busy} onClick={()=>start(x.id)} className="rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-5 text-left hover:border-[var(--primary)] disabled:opacity-50"><strong className="text-lg">{x.title}</strong><p className="mt-1 text-sm text-[var(--muted)]">{x.desc}</p><span className="mt-5 block text-sm font-semibold text-[var(--primary)]">{busy?"Menyiapkan...":"Mulai →"}</span></button>)}</div>{error&&<p role="alert" className="mt-4 text-sm text-[var(--wrong)]">{error}</p>}</div></main>;
}
