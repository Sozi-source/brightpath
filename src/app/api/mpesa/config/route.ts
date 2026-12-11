import { NextResponse } from "next/server";
import { getPublicTillConfig } from "@/lib/mpesaTill";

export async function GET() {
  return NextResponse.json(getPublicTillConfig(), {
    headers: { "Cache-Control": "no-store" },
  });
}
