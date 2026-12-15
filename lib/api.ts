import {
  handleLocalApi,
  LocalStoreError,
  readStore,
  saveGeneratedWorld,
  saveMaterialAnalysis,
  saveTemporaryMaterial,
} from "./local-store";
import type { MaterialAnalysis } from "@/shared/schemas/analysis";
import type { WorldConfig } from "@/shared/schemas/world";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

async function networkFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers = new Headers(init.headers);
  if (!isFormData && init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(path, { ...init, headers });
  const contentType = res.headers.get("content-type") ?? "";
  const data = contentType.includes("application/json") ? await res.json() : null;

  if (!res.ok) {
    const message = data?.error || `Request failed (${res.status})`;
    throw new ApiError(res.status, message, data?.details);
  }

  return data as T;
}

const lastJobById = new Map<string, { id: string; status: string; worldId?: string; message?: string }>();

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = new URL(path, "http://local.test");
  const pathname = url.pathname;
  const method = (init.method || "GET").toUpperCase();

  // Stateless backend health check
  if (pathname === "/api/health" && method === "GET") {
    return networkFetch<T>(path, init);
  }

  // Upload -> stateless Express extraction -> save into temporary browser storage
  if (pathname === "/api/materials/upload" && method === "POST") {
    const { extracted } = await networkFetch<{
      extracted: {
        title: string;
        sourceType: "PDF" | "DOCX" | "TXT" | "TEXT";
        fileName: string | null;
        mimeType: string;
        sizeBytes: number;
        extractedText: string;
        charCount: number;
      };
    }>("/api/materials/extract", init);
    try {
      const material = saveTemporaryMaterial(extracted);
      return { material } as T;
    } catch (err) {
      if (err instanceof LocalStoreError) throw new ApiError(err.status, err.message, err.details);
      throw err;
    }
  }

  // Analyze -> stateless Express AI/demo analyzer -> save into temporary browser storage
  if (pathname === "/api/generation/analyze" && method === "POST") {
    const body = JSON.parse(String(init.body || "{}")) as { materialId: string };
    const store = readStore();
    const mat = store.materials.find((m) => m.id === body.materialId);
    if (!mat) throw new ApiError(404, "Material not found in temporary storage");
    const owner = store.users.find((u) => u.id === store.currentUserId);
    const lang = owner?.preferredLanguage === "id" ? "id" : "en";

    const res = await networkFetch<{ analysis: MaterialAnalysis; analysisMode: string; isDemo: boolean }>(
      "/api/generation/analyze",
      {
        method: "POST",
        body: JSON.stringify({ title: mat.title, extractedText: mat.extractedText, lang }),
      },
    );
    saveMaterialAnalysis(mat.id, res.analysis, res.analysisMode);
    const job = {
      id: `job_${Date.now()}`,
      status: "SUCCEEDED",
      message: `Analyzed (${res.analysisMode}): ${res.analysis.topics.length} learning units.`,
    };
    lastJobById.set(job.id, job);
    return { job } as T;
  }

  // Generate RPG world -> stateless Express AI/demo generator -> save into temporary browser storage
  if (pathname === "/api/generation/world" && method === "POST") {
    const cfg = JSON.parse(String(init.body || "{}")) as { materialId: string; [k: string]: unknown };
    const store = readStore();
    const mat = store.materials.find((m) => m.id === cfg.materialId);
    if (!mat || !mat.analysis) throw new ApiError(400, "Analyze the material first");
    const owner = store.users.find((u) => u.id === store.currentUserId);
    const lang = owner?.preferredLanguage === "id" ? "id" : "en";

    const res = await networkFetch<{
      worldConfig: WorldConfig;
      generationMode: string;
      isDemo: boolean;
      flagged: number;
    }>("/api/generation/world", {
      method: "POST",
      body: JSON.stringify({
        extractedText: mat.extractedText,
        analysis: mat.analysis,
        config: cfg,
        lang,
      }),
    });
    const worldId = saveGeneratedWorld(res.worldConfig, {
      materialId: mat.id,
      generationMode: res.generationMode,
      isDemo: res.isDemo,
    });
    const job = {
      id: `job_${Date.now()}`,
      status: "SUCCEEDED",
      worldId,
      message: `Generated (${res.generationMode}) in temporary browser storage.`,
    };
    lastJobById.set(job.id, job);
    return { job } as T;
  }

  const jobMatch = pathname.match(/^\/api\/generation\/([^/]+)\/status$/);
  if (jobMatch && method === "GET") {
    const job = lastJobById.get(jobMatch[1]) ?? { id: jobMatch[1], status: "SUCCEEDED" };
    return { job } as T;
  }

  // All other routes run against temporary browser storage (localStorage)
  try {
    return (await handleLocalApi(path, init)) as T;
  } catch (err) {
    if (err instanceof LocalStoreError) {
      throw new ApiError(err.status, err.message, err.details);
    }
    throw err;
  }
}
