import { NextResponse } from "next/server";
import { resolveActiveProvider } from "@/server/src/config/env";

export async function GET() {
  const active = resolveActiveProvider();
  return NextResponse.json({
    ok: true,
    service: "materiaplay-api",
    storage: "browser-temporary",
    aiProvider: active,
    demoMode: active === "demo",
  });
}
