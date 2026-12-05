"use client";
import { useEffect,useState } from "react";
import { LEVEL_LABEL } from "@/config/game";
type Stats={totalCompleted:number;currentStreak:number;longestStreak:number;byLevel:Record<string,{completed:number;averageSeconds:number;bestScore:number}>;recent:Array<{level:string;score:number;elapsedSeconds:number;finishedAt:string}>};
const time=(n:number)=>`${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;
export function ProfileStats(){
 const [stats,setStats]=useState<Stats|null>(null);const [error,setError]=useState("");
 useEffect(()=>{fetch("/api/me/stats").then(async r=>{const b=await r.json();if(!r.ok)throw new Error(b.error||"Gagal memuat statistik.");return b as Stats}).then(setStats).catch(e=>setError(e instanceof Error?e.message:"Gagal memuat statistik."));},[]);
 if(error)return <p role="alert" className="mt-4 text-sm text-[var(--muted)]">{error}</p>;
 if(!stats)return <p className="mt-4 text-sm text-[var(--muted)]">Memuat statistik...</p>;
 return <section className="mt-5 space-y-5">
  <div className="grid grid-cols-3 gap-2">
   <div className="rounded-xl bg-[var(--cell-word)] p-3"><strong className="block text-xl">{stats.totalCompleted}</strong><span className="text-xs text-[var(--muted)]">Selesai</span></div>
   <div className="rounded-xl bg-[var(--cell-word)] p-3"><strong className="block text-xl">{stats.currentStreak}</strong><span className="text-xs text-[var(--muted)]">Streak kini</span></div>
   <div className="rounded-xl bg-[var(--cell-word)] p-3"><strong className="block text-xl">{stats.longestStreak}</strong><span className="text-xs text-[var(--muted)]">Streak terbaik</span></div>
  </div>
  <div><h2 className="font-semibold">Statistik per level</h2><div className="mt-2 divide-y divide-[var(--cell-border)]">{Object.entries(stats.byLevel).map(([level,v])=><div key={level} className="flex items-center justify-between py-2 text-sm"><span>{LEVEL_LABEL[level as keyof typeof LEVEL_LABEL]??level}</span><span className="text-[var(--muted)]">{v.completed} selesai · rata-rata {time(v.averageSeconds)} · terbaik {v.bestScore}</span></div>)}</div></div>
  <div><h2 className="font-semibold">10 permainan terakhir</h2>{stats.recent.length===0?<p className="mt-2 text-sm text-[var(--muted)]">Belum ada permainan selesai.</p>:<div className="mt-2 divide-y divide-[var(--cell-border)]">{stats.recent.map((v,i)=><div key={v.finishedAt+i} className="flex justify-between gap-2 py-2 text-sm"><span>{LEVEL_LABEL[v.level as keyof typeof LEVEL_LABEL]??v.level}<span className="ml-2 text-xs text-[var(--muted)]">{new Date(v.finishedAt).toLocaleDateString("id-ID")}</span></span><span className="text-right">{v.score} · {time(v.elapsedSeconds)}</span></div>)}</div>}</div>
 </section>
}
