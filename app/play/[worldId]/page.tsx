import React, { Suspense } from "react";
import { GameShell } from "@/components/game/game-shell";

async function PlayWorldLoader({ params }: { params: Promise<{ worldId: string }> }) {
  const { worldId } = await params;
  return <GameShell worldId={worldId} />;
}

export default function PlayWorldPage({ params }: { params: Promise<{ worldId: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#070b18] text-sm text-slate-300">
          Loading RPG World...
        </div>
      }
    >
      <PlayWorldLoader params={params} />
    </Suspense>
  );
}
