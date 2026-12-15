import { Router } from "express";
import multer from "multer";
import { asyncHandler, badRequest, parse } from "../../lib/http";
import { uploadLimiter } from "../../middleware/rateLimit";
import { env } from "../../config/env";
import { TextMaterialSchema } from "../../../../shared/schemas/api";
import { detectSourceType, extractText, mimeFor, normalizeText } from "./extraction.service";

export const materialsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(), // files are processed in memory and never written to disk or DB
  limits: { fileSize: env.MAX_UPLOAD_MB * 1024 * 1024, files: 1 },
});

/**
 * POST /api/materials/extract
 * Stateless extraction: reads PDF/DOCX/TXT in memory and returns extracted text
 * to the browser so it can be stored temporarily in browser cache/localStorage.
 */
materialsRouter.post(
  "/extract",
  uploadLimiter,
  upload.single("file"),
  asyncHandler(async (req, res) => {
    if (req.file) {
      const source = detectSourceType(req.file.originalname, req.file.buffer);
      const extractedText = await extractText(source, req.file.buffer);
      const rawTitle =
        typeof req.body?.title === "string" && req.body.title.trim()
          ? req.body.title.trim()
          : req.file.originalname.replace(/\.[^.]+$/, "");
      return res.status(200).json({
        extracted: {
          title: rawTitle.slice(0, 200),
          sourceType: source,
          fileName: req.file.originalname.slice(0, 255),
          mimeType: mimeFor(source),
          sizeBytes: req.file.size,
          extractedText,
          charCount: extractedText.length,
        },
      });
    }

    const body = parse(TextMaterialSchema, req.body);
    const extractedText = normalizeText(body.text);
    if (!extractedText) throw badRequest("Provide a file or text");
    return res.status(200).json({
      extracted: {
        title: body.title,
        sourceType: "TEXT" as const,
        fileName: null,
        mimeType: "text/plain",
        sizeBytes: Buffer.byteLength(body.text),
        extractedText,
        charCount: extractedText.length,
      },
    });
  }),
);
