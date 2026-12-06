import { apiError, json } from "@/lib/api/http";
import { insertDailyPuzzle, insertSession, getDailyPuzzle, getDailySession, getSession, loadWordPool } from "@/lib/puzzle/db";
import { generateForLevel } from "@/lib/puzzle/generate";
import { buildStoredPuzzle } from "@/lib/puzzle/layout";
import { toSessionResponse } from "@/lib/puzzle/response";
import { wibDate } from "@/lib/time/wib";
import { getActor } from "@/lib/session/deps";

export const dynamic = "force-dynamic";

// GET /api/puzzle/daily: one deterministic puzzle per WIB calendar date.
export async function GET(req:Request):Promise<Response>{
  try {
    const date=wibDate(new Date());
    const { userId }=await getActor();
    let daily=await getDailyPuzzle(date);
    if(!daily){
      const seed=`tts-lala-daily-${date}`;
      const pool=await loadWordPool();
      const generated=generateForLevel("sedang",seed,pool);
      if (!generated.stats.passedGate) {
        console.warn("[puzzle/daily] quality gate missed", { level: "sedang", bankWords: pool.length, stats: generated.stats });
      }
      const built=buildStoredPuzzle(generated);
      await insertDailyPuzzle({date,level:"sedang",seed,...built});
      daily=await getDailyPuzzle(date);
      if(!daily) throw new Error("Daily puzzle could not be persisted.");
    }

    const requestedSessionId=new URL(req.url).searchParams.get("sessionId");
    let session=userId ? await getDailySession(userId,date) : requestedSessionId ? await getSession(requestedSessionId) : null;
    if(session && (session.user_id!==userId || !session.is_daily || session.daily_date!==date || !["active","completed"].includes(session.status))) session=null;
    if(!session){
      const sessionId=await insertSession({
        userId,level:"sedang",seed:daily.seed,layout:daily.layout,solution:daily.solution,
        isDaily:true,dailyDate:date,
      });
      session=await getSession(sessionId);
    }
    if(!session) throw new Error("Daily session could not be loaded.");
    return json(toSessionResponse(session));
  } catch(err) {
    console.error("[puzzle/daily] failed",err);
    return apiError(500,"daily_unavailable","Tantangan harian belum tersedia. Coba lagi nanti.");
  }
}
