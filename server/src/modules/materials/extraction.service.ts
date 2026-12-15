import { badRequest } from "../../lib/http";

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

async function extractPdf(buffer: Buffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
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

async function extractDocx(buffer: Buffer): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return result.value;
}

export async function extractText(source: SupportedSource, buffer: Buffer): Promise<string> {
  let raw: string;
  try {
    if (source === "PDF") raw = await extractPdf(buffer);
    else if (source === "DOCX") raw = await extractDocx(buffer);
    else raw = buffer.toString("utf8");
  } catch (err) {
    console.warn("[extraction] failed", err);
    throw badRequest("Could not read text from this file. It may be corrupted, encrypted, or image-only.");
  }
  const text = normalizeText(raw);
  if (text.length < 200) {
    throw badRequest("Not enough readable text was found (minimum 200 characters). Scanned PDFs are not supported.");
  }
  return text;
}
