import { NextRequest, NextResponse } from "next/server";
import { cogneeImprove } from "@/lib/cognee";

/**
 * Called when the user clicks "New Session". Bridges everything remembered
 * in the just-finished session into the permanent graph, so the NEXT
 * session's recall() can see it. This is the one improve() call in the
 * whole app — see lib/cognee.ts header for why this is the riskiest call
 * to verify before your demo.
 */
export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== "string") {
      return NextResponse.json({ error: "sessionId is required" }, { status: 400 });
    }

    const result = await cogneeImprove(sessionId);
    return NextResponse.json({ bridged: result.ok });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message ?? "unknown error" }, { status: 500 });
  }
}
