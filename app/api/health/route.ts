import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

/**
 * Liveness probe for uptime monitors. Checks the database too, so a wedged
 * Postgres doesn't look like a healthy site.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`select 1`;
    return NextResponse.json(
      { ok: true, db: "up", time: new Date().toISOString() },
      { headers: { "cache-control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      { ok: false, db: "down", time: new Date().toISOString() },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
