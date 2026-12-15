import { NextResponse } from "next/server";
import { env } from "@/server/src/config/env";
import { HttpError } from "@/server/src/lib/http";
import { TextMaterialSchema } from "@/shared/schemas/api";
import {
  detectSourceType,
  extractText,
  mimeFor,
  normalizeText,
} from "@/server/src/modules/materials/extraction.service";

export const maxDuration = 60;

export async function POST(req: Request) {
  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "Provide a PDF, DOCX, or TXT file" }, { status: 400 });
      }
      const maxBytes = env.MAX_UPLOAD_MB * 1024 * 1024;
      if (file.size > maxBytes) {
        return NextResponse.json({ error: `File exceeds the ${env.MAX_UPLOAD_MB} MB limit` }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const source = detectSourceType(file.name, buffer);
      const extractedText = await extractText(source, buffer);
      const rawTitle = formData.get("title");
      const title =
        typeof rawTitle === "string" && rawTitle.trim()
          ? rawTitle.trim()
          : file.name.replace(/\.[^.]+$/, "");

      return NextResponse.json({
        extracted: {
          title: title.slice(0, 200),
          sourceType: source,
          fileName: file.name.slice(0, 255),
          mimeType: mimeFor(source),
          sizeBytes: file.size,
          extractedText,
          charCount: extractedText.length,
        },
      });
    }

    const json = (await req.json()) as unknown;
    const parsed = TextMaterialSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.issues },
        { status: 400 },
      );
    }
    const extractedText = normalizeText(parsed.data.text);
    return NextResponse.json({
      extracted: {
        title: parsed.data.title,
        sourceType: "TEXT" as const,
        fileName: null,
        mimeType: "text/plain",
        sizeBytes: Buffer.byteLength(parsed.data.text),
        extractedText,
        charCount: extractedText.length,
      },
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return NextResponse.json({ error: err.message, details: err.details }, { status: err.status });
    }
    console.error("[api/materials/extract]", err);
    return NextResponse.json({ error: "Failed to process uploaded material" }, { status: 500 });
  }
}
