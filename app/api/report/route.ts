import { z } from "zod";
import { getActor } from "@/lib/session/deps";
import { rateLimit } from "@/lib/api/rate-limit";
import { createSupabaseAdmin } from "@/lib/supabase/server-client";
import { NextResponse } from "next/server";

export const dynamic="force-dynamic";

const bodySchema=z.object({
  clueId:z.number().int().positive(),
  wordId:z.number().int().positive(),
  sessionId:z.string().uuid(),
  reason:z.string().trim().max(200).optional().default(""),
});

export async function POST(req:Request):Promise<Response>{
  try {
    const body=bodySchema.safeParse(await req.json().catch(()=>null));
    if(!body.success)return NextResponse.json({error:{code:"INVALID_REPORT",message:"Data laporan tidak valid."}},{status:400});
    const actor=await getActor();
    rateLimit("report",actor.clientId,{max:10,windowMs:60*60*1000});
    const db=createSupabaseAdmin();
    let duplicateQuery=db.from("clue_reports").select("id").eq("clue_id",body.data.clueId).eq("session_id",body.data.sessionId).limit(1);
    duplicateQuery=actor.userId ? duplicateQuery.eq("user_id",actor.userId) : duplicateQuery.is("user_id",null);
    const {data:existing,error:lookupError}=await duplicateQuery.maybeSingle();
    if(lookupError)throw lookupError;
    if(existing)return NextResponse.json({ok:true,duplicate:true});
    const {error}=await db.from("clue_reports").insert({
      clue_id:body.data.clueId,word_id:body.data.wordId,session_id:body.data.sessionId,
      user_id:actor.userId,reason:body.data.reason||null,
    });
    if(error)throw error;
    return NextResponse.json({ok:true},{status:201});
  } catch(error) {
    console.error("[report] failed",error);
    return NextResponse.json({error:{code:"REPORT_FAILED",message:"Gagal mengirim laporan. Coba lagi nanti."}},{status:500});
  }
}
