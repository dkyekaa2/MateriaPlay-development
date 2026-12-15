import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { badRequest } from "../../lib/http";
import { env, geminiApiKey } from "../../config/env";

/**
 * STEP 1 — Material extraction. Uploaded files are untrusted: we only read
 * text, never execute embedded content, and cap the resulting size.
 */
export const MAX_EXTRACTED_CHARS = 200_000;

export type SupportedSource = "PDF" | "DOCX" | "TXT";

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Determine the source type from extension + magic bytes (not the client-provided MIME alone). */
export function detectSourceType(fileName: string, buffer: Buffer): SupportedSource {
  const ext = fileName.toLowerCase().split(".").pop();
  const isPdf = buffer.subarray(0, 5).toString("latin1") === "%PDF-";
  const isZip = buffer[0] === 0x50 && buffer[1] === 0x4b; // DOCX is a zip container
  if (ext === "pdf" && isPdf) return "PDF";
  if (ext === "docx" && isZip) return "DOCX";
  if (ext === "txt" || ext === "md") {
    if (buffer.includes(0)) throw badRequest("The text file appears to be binary");
    return "TXT";
  }
  throw badRequest("Unsupported or mismatched file type. Upload a PDF, DOCX or TXT file.");
}

export function mimeFor(source: SupportedSource): string {
  return source === "PDF" ? "application/pdf" : source === "DOCX" ? DOCX_MIME : "text/plain";
}

export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

async function extractPdfTextLayer(buffer: Buffer): Promise<string> {
  // Ensure pdfjs-dist worker is resolvable in Vercel/Next.js serverless bundles.
  const workerPath = path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  if (fs.existsSync(workerPath)) {
    pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(workerPath).href;
  }
  // Pre-load worker module on globalThis so fake-worker mode in Node doesn't rely on relative paths.
  if (!(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker) {
    try {
      // @ts-expect-error pdfjs-dist worker module does not ship a .d.ts file
      const workerMod = await import("pdfjs-dist/legacy/build/pdf.worker.mjs");
      (globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = workerMod;
    } catch {
      // Fall back to workerSrc if pre-load isn't needed
    }
  }

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    disableFontFace: true,
  });
  const doc = await loadingTask.promise;
  try {
    const pages: string[] = [];
    const maxPages = Math.min(doc.numPages, 150);
    for (let i = 1; i <= maxPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      let line = "";
      const lines: string[] = [];
      for (const item of content.items) {
        if (!("str" in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          lines.push(line);
          line = "";
        }
      }
      if (line) lines.push(line);
      pages.push(lines.join("\n"));
    }
    return pages.join("\n\n");
  } finally {
    await doc.cleanup();
    await loadingTask.destroy();
  }
}

/**
 * Multimodal fallback via Gemini: reads PDFs whose pages are images/scans
 * containing written text, or recovers when the PDF text layer is unavailable.
 */
async function extractPdfWithGemini(buffer: Buffer): Promise<string> {
  if (!geminiApiKey) {
    throw new Error("GEMINI_API_KEY is not configured for image-text PDF extraction");
  }
  const model = env.AI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const base = (env.AI_BASE_URL?.trim() || "https://generativelanguage.googleapis.com/v1beta").replace(/\/$/, "");

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), env.AI_TIMEOUT_MS);
  try {
    const res = await fetch(`${base}/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": geminiApiKey },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              {
                text: `Extract all readable educational text from this PDF document, including any text written inside images, diagrams, slides, or scanned pages.
Rules:
- Output ONLY the extracted text, preserving headings and paragraphs cleanly.
- Do not summarize, translate, or invent content.
- If the PDF contains only pictures/photos with NO readable written text at all, output exactly: NO_READABLE_TEXT`,
              },
              {
                inlineData: {
                  mimeType: "application/pdf",
                  data: buffer.toString("base64"),
                },
              },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });
    if (!res.ok) {
      throw new Error(`Gemini PDF extraction error ${res.status}: ${(await res.text()).slice(0, 200)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim() ?? "";
    if (!text || text === "NO_READABLE_TEXT") {
      return "";
    }
    return text;
  } finally {
    clearTimeout(t);
  }
}

async function extractPdf(buffer: Buffer): Promise<string> {
  let raw = "";
  let textLayerError: unknown = null;
  try {
    raw = await extractPdfTextLayer(buffer);
  } catch (err) {
    textLayerError = err;
    console.warn("[extraction] pdfjs text layer failed, trying Gemini fallback if available:", err);
  }

  const normalized = normalizeText(raw);
  if (normalized.length >= 200) {
    return normalized;
  }

  // Fallback to Gemini multimodal extraction for image-based PDFs containing written text
  if (geminiApiKey) {
    try {
      const ocrRaw = await extractPdfWithGemini(buffer);
      const ocrNormalized = normalizeText(ocrRaw);
      if (ocrNormalized.length >= 200) {
        return ocrNormalized;
      }
      throw badRequest(
        "No readable text was found inside this PDF (including inside images). Please upload a PDF with clear written text (minimum 200 characters).",
      );
    } catch (err) {
      if (err instanceof Error && err.name === "HttpError") throw err;
      if (err instanceof Error && err.constructor.name === "HttpError") throw err;
      console.warn("[extraction] Gemini PDF fallback failed:", err);
      throw badRequest("Could not read text from this PDF. It may be encrypted, corrupted, or contain no readable text.");
    }
  }

  if (textLayerError) {
    throw badRequest("Could not read text from this PDF. It may be corrupted or encrypted.");
  }
  throw badRequest(
    "This PDF appears to be image-only and GEMINI_API_KEY is not configured to read text from images.",
  );
}

async function extractDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractText(source: SupportedSource, buffer: Buffer): Promise<string> {
  if (source === "PDF") {
    return extractPdf(buffer);
  }
  let raw: string;
  try {
    raw = source === "DOCX" ? await extractDocx(buffer) : buffer.toString("utf8");
  } catch (err) {
    console.warn("[extraction] failed", err);
    throw badRequest("Could not read text from this file. It may be corrupted or encrypted.");
  }
  const text = normalizeText(raw);
  if (text.length < 200) {
    throw badRequest("Not enough readable text was found (minimum 200 characters).");
  }
  return text;
}
