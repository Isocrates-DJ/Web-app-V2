// Vercel Cron entry. Runs every 30 minutes (configured in vercel.json) and
// kicks off `runDueSyncs` to refresh any integration whose `nextSyncAt` has elapsed.
//
// Vercel signs cron requests with a header `Authorization: Bearer <CRON_SECRET>`.
// In production CRON_SECRET should be set as an env var; in dev we accept all calls.

import { NextResponse } from "next/server";
import { runDueSyncs } from "@/lib/integrations/runner";

export const dynamic = "force-dynamic";
// Cap the function so we don't get killed mid-sync. Vercel hobby max is 60s;
// pro is 300s. Bump this if your sync queue grows.
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization") ?? "";
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await runDueSyncs();
  return NextResponse.json({ ok: true, ...result });
}
