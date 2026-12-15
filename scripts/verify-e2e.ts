import assert from "node:assert/strict";
import type { Server } from "node:http";
import { createApp } from "../server/src/index";
import {
  clearTemporaryStore,
  handleLocalApi,
  saveGeneratedWorld,
  saveMaterialAnalysis,
  saveTemporaryMaterial,
} from "../lib/local-store";
import type { MaterialAnalysis } from "../shared/schemas/analysis";
import type { WorldConfig } from "../shared/schemas/world";

function buildSamplePdf(): Buffer {
  const lines = [
    "BT /F1 12 Tf 40 740 Td",
    "(Cellular Respiration and ATP Synthesis) Tj 0 -20 Td",
    "(Cellular respiration is the metabolic pathway in which cells harvest energy from glucose to produce ATP.) Tj 0 -18 Td",
    "(Glycolysis occurs in the cytoplasm and splits one six-carbon glucose molecule into two pyruvate molecules.) Tj 0 -18 Td",
    "(The citric acid cycle takes place in the mitochondrial matrix and generates NADH and FADH2 electron carriers.) Tj 0 -18 Td",
    "(Oxidative phosphorylation uses the electron transport chain on the inner mitochondrial membrane to drive ATP synthase.) Tj",
    "ET",
  ].join("\n");

  const objs = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
    `4 0 obj << /Length ${Buffer.byteLength(lines)} >>\nstream\n${lines}\nendstream\nendobj\n`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const o of objs) {
    offsets.push(Buffer.byteLength(pdf));
    pdf += o;
  }
  const xrefPos = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return Buffer.from(pdf, "utf8");
}

async function run() {
  clearTemporaryStore();
  const app = createApp();
  const server: Server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;
  const baseUrl = `http://127.0.0.1:${port}`;
  console.log(`[e2e] stateless API running at ${baseUrl}`);

  try {
    // 1. Health check confirms no database & browser-temporary storage
    const health = (await (await fetch(`${baseUrl}/api/health`)).json()) as {
      ok: boolean;
      storage: string;
    };
    assert.equal(health.ok, true);
    assert.equal(health.storage, "browser-temporary");
    console.log("✔ 1. Stateless API healthy (storage=browser-temporary)");

    // 2. Create username-only profile in localStorage & persist language preference
    await handleLocalApi("/api/auth/profile", {
      method: "POST",
      body: JSON.stringify({
        username: "TempCreator",
        primaryRole: "CREATOR",
        preferredLanguage: "id",
      }),
    });
    const me = (await handleLocalApi("/api/auth/me")) as { user: { username: string; preferredLanguage: string } };
    assert.equal(me.user.username, "TempCreator");
    assert.equal(me.user.preferredLanguage, "id");
    console.log("✔ 2. Username-only profile created & language persisted in localStorage");

    // 3. Stateless PDF extraction on Express -> save into temporary store
    const fd = new FormData();
    fd.append("file", new Blob([new Uint8Array(buildSamplePdf())], { type: "application/pdf" }), "respiration.pdf");
    fd.append("title", "Cellular Respiration PDF");
    const extractRes = await fetch(`${baseUrl}/api/materials/extract`, { method: "POST", body: fd });
    assert.equal(extractRes.status, 200);
    const { extracted } = (await extractRes.json()) as {
      extracted: {
        title: string;
        sourceType: "PDF";
        fileName: string;
        mimeType: string;
        sizeBytes: number;
        extractedText: string;
        charCount: number;
      };
    };
    assert.equal(extracted.sourceType, "PDF");
    assert(extracted.charCount >= 200);
    const savedMat = saveTemporaryMaterial(extracted);
    console.log(`✔ 3. PDF extracted statelessly (${extracted.charCount} chars) & stored temporarily`);

    // 4. Stateless analysis & RPG generation -> saved in temporary store
    const analyzeRes = await fetch(`${baseUrl}/api/generation/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: savedMat.title,
        extractedText: extracted.extractedText,
        lang: "id",
      }),
    });
    assert.equal(analyzeRes.status, 200);
    const { analysis, analysisMode } = (await analyzeRes.json()) as {
      analysis: MaterialAnalysis;
      analysisMode: string;
    };
    saveMaterialAnalysis(savedMat.id, analysis, analysisMode);

    const worldRes = await fetch(`${baseUrl}/api/generation/world`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        extractedText: extracted.extractedText,
        analysis,
        lang: "id",
        config: {
          materialId: savedMat.id,
          worldName: "Realm of ATP",
          audience: "TEENAGERS",
          difficulty: "MEDIUM",
          theme: "nature",
          regionCount: 1,
          questionsPerRegion: 3,
          includeBoss: true,
          questionTypes: ["MULTIPLE_CHOICE", "TRUE_FALSE", "FILL_BLANK"],
        },
      }),
    });
    assert.equal(worldRes.status, 200);
    const { worldConfig, generationMode, isDemo } = (await worldRes.json()) as {
      worldConfig: WorldConfig;
      generationMode: string;
      isDemo: boolean;
    };
    const worldId = saveGeneratedWorld(worldConfig, {
      materialId: savedMat.id,
      generationMode,
      isDemo,
    });
    await handleLocalApi(`/api/worlds/${worldId}/publish`, {
      method: "POST",
      body: JSON.stringify({ acknowledgeReview: true }),
    });
    console.log("✔ 4. Stateless analysis & RPG world generation saved to temporary store");

    // 5. Play demo world & verify temporary cache clear removes uploaded PDF & custom world
    await handleLocalApi("/api/auth/profile", {
      method: "POST",
      body: JSON.stringify({ username: "Aiden", primaryRole: "PLAYER" }),
    });
    const library = (await handleLocalApi("/api/worlds")) as { worlds: Array<{ id: string; name: string }> };
    assert(library.worlds.some((w) => w.id === worldId), "Custom world exists before cache clear");

    const vitalia = library.worlds.find((w) => w.name.includes("Vitalia"))!;
    const started = (await handleLocalApi("/api/game/start", {
      method: "POST",
      body: JSON.stringify({ worldId: vitalia.id }),
    })) as { regions: Array<{ enemies: Array<{ id: string }> }> };
    const bat = (await handleLocalApi("/api/game/battle/start", {
      method: "POST",
      body: JSON.stringify({ worldId: vitalia.id, enemyId: started.regions[0].enemies[0].id }),
    })) as { battle: { id: string } };
    assert(bat.battle.id);

    // Clear temporary store (simulates clearing browser cache / switching devices)
    clearTemporaryStore();
    const afterClear = (await handleLocalApi("/api/worlds")) as { worlds: Array<{ id: string }> };
    assert.equal(afterClear.worlds.some((w) => w.id === worldId), false, "Custom world vanished after cache clear");
    console.log("✔ 5. Gameplay works locally & clearing cache removes all temporary PDFs/worlds");

    console.log("\nALL TEMPORARY-STORAGE & STATELESS API CHECKS PASSED!");
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

run().catch((err) => {
  console.error("[e2e] FAILED:", err);
  process.exit(1);
});
