import React, { Suspense } from "react";
import { WorldEditor } from "@/components/creator/world-editor";

async function WorldEditorLoader({ params }: { params: Promise<{ worldId: string }> }) {
  const { worldId } = await params;
  return <WorldEditor worldId={worldId} />;
}

export default function EditWorldPage({ params }: { params: Promise<{ worldId: string }> }) {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Opening Game Editor...</div>}>
      <WorldEditorLoader params={params} />
    </Suspense>
  );
}
