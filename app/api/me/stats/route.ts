import { NextResponse } from "next/server";
import { getAuthUser, createSupabaseAdmin } from "@/lib/supabase/server-client";

export const dynamic="force-dynamic";
function wibDay(value:string):string {
 return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(value));
}
function addDays(day:string,delta:number):string {
 const d=new Date(`${day}T00:00:00+07:00`);d.setUTCDate(d.getUTCDate()+delta);
 return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Jakarta",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
}
export async function GET():Promise<Response>{
 try{
  const user=await getAuthUser();if(!user)return NextResponse.json({error:"Silakan masuk dulu."},{status:401});
  const db=createSupabaseAdmin();
  const [{data:sessions,error:sErr},{data:scores,error:scErr}]=await Promise.all([
   db.from("puzzle_sessions").select("id,level,finished_at,elapsed_seconds").eq("user_id",user.id).eq("status","completed").not("finished_at","is",null).order("finished_at",{ascending:false}),
   db.from("scores").select("session_id,score,counts_for_leaderboard").eq("user_id",user.id),
  ]);
  if(sErr)throw sErr;if(scErr)throw scErr;
  const scoreBySession=new Map((scores??[]).map(x=>[x.session_id,x]));
  const completed=sessions??[];
  const days=[...new Set(completed.map(x=>wibDay(x.finished_at!)))].sort();
  let longest=0,run=0,previous="";
  for(const day of days){run=previous&&addDays(previous,1)===day?run+1:1;longest=Math.max(longest,run);previous=day;}
  const today=wibDay(new Date().toISOString());
  let current=days.includes(today)?1:0;let cursor=today;
  while(current>0){const prev=addDays(cursor,-1);if(!days.includes(prev))break;current++;cursor=prev;}
  const byLevel:Record<string,{completed:number;averageSeconds:number;bestScore:number}>={};
  for(const row of completed){
   const item=byLevel[row.level]??{completed:0,averageSeconds:0,bestScore:0};
   item.completed++;item.averageSeconds+=row.elapsed_seconds;
   const score=scoreBySession.get(row.id)?.score??0;item.bestScore=Math.max(item.bestScore,score);
   byLevel[row.level]=item;
  }
  for(const item of Object.values(byLevel))item.averageSeconds=Math.round(item.averageSeconds/item.completed);
  const recent=completed.slice(0,10).map(row=>({level:row.level,score:scoreBySession.get(row.id)?.score??0,elapsedSeconds:row.elapsed_seconds,finishedAt:row.finished_at}));
  return NextResponse.json({totalCompleted:completed.length,currentStreak:current,longestStreak:longest,byLevel,recent});
 }catch(error){console.error("[me/stats] failed",error);return NextResponse.json({error:"Gagal memuat statistik."},{status:500});}
}
