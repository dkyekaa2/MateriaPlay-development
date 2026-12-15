import { NextResponse } from "next/server";
import { env, resolveActiveProvider } from "@/server/src/config/env";

export async function GET() {
  const active = resolveActiveProvider();
  return NextResponse.json({
    provider: active,
    demo: active === "demo",
    model: active === "demo" ? null : env.AI_MODEL?.trim() || (active === "gemini" ? "gemini-3.5-flash-lite" : null),
  });
}
