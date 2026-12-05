"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function DailyPage(){
 const router=useRouter(); const [error,setError]=useState("");
 useEffect(()=>{
  let alive=true;
  const savedId=window.localStorage.getItem("tts-lala-daily-session");
  const dailyUrl=savedId?`/api/puzzle/daily?sessionId=${encodeURIComponent(savedId)}`:"/api/puzzle/daily";
  fetch(dailyUrl)
   .then(async res=>{const body=await res.json();if(!res.ok)throw new Error(body?.error?.message||"Tantangan harian belum tersedia.");return body as {sessionId:string;status:string};})
   .then(body=>{if(!alive)return;window.localStorage.setItem("tts-lala-daily-session",body.sessionId);router.replace(body.status==="active"?`/main/${body.sessionId}`:`/selesai/${body.sessionId}`);})
   .catch(e=>alive&&setError(e instanceof Error?e.message:"Gagal memuat tantangan harian."));
  return()=>{alive=false};
 },[router]);
 return <main className="grid min-h-screen place-items-center bg-[var(--bg)] p-5 text-[var(--text)]"><section className="w-full max-w-md rounded-2xl border border-[var(--cell-border)] bg-[var(--surface)] p-6"><Link href="/" className="text-sm font-semibold text-[var(--primary)]">← Beranda</Link><p className="mt-6 text-xs font-bold uppercase tracking-widest text-[var(--primary)]">Tantangan Harian</p><h1 className="mt-2 text-2xl font-black">Puzzle Sedang hari ini</h1>{error?<><p role="alert" className="mt-3 text-sm text-[var(--wrong)]">{error}</p><button type="button" onClick={()=>window.location.reload()} className="mt-4 rounded-xl bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white">Coba lagi</button></>:<p className="mt-3 text-sm text-[var(--muted)]">Menyiapkan tantangan hari ini...</p>}</section></main>;
}
