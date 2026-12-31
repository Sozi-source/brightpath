import { NextResponse } from "next/server";
import { getPublicTillConfig } from "@/lib/billing/mpesaTill";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getPublicTillConfig(), {
    headers: { "Cache-Control": "no-store" },
  });
}
