"use client";

import React, { useRef, useState } from "react";
import { CheckCircle2, FileText, FileUp, Sparkles, UploadCloud } from "lucide-react";
import { apiFetch, ApiError } from "@/lib/api";
import { Badge, Button, Card, Input, Textarea } from "@/components/ui/primitives";
import { formatBytes } from "@/lib/utils";

export interface UploadedMaterialSummary {
  id: string;
  title: string;
  sourceType: "PDF" | "DOCX" | "TXT" | "TEXT";
  fileName?: string | null;
  sizeBytes: number;
  charCount: number;
  status: string;
  preview?: string;
}

const SAMPLE_SOLAR_SYSTEM = `# The Solar System and Planetary Science

## The Sun and Inner Terrestrial Planets
The Sun is a G-type main-sequence star containing over 99.8 percent of the total mass of the Solar System and generating energy through nuclear fusion of hydrogen into helium in its core.
Terrestrial planets are the four rocky inner planets — Mercury, Venus, Earth, and Mars — composed primarily of silicate rock and metallic cores. Venus experiences a runaway greenhouse effect due to its dense carbon dioxide atmosphere, making it the hottest planet in the Solar System.

## Gas Giants, Ice Giants, and Moons
Jupiter and Saturn are gas giants composed predominantly of hydrogen and helium with deep atmospheres and ring systems. Jupiter's Great Red Spot is a persistent anticyclonic storm larger than Earth.
Uranus and Neptune are ice giants containing high proportions of water, ammonia, and methane ices above rocky cores. Europa and Enceladus are icy moons that harbor subsurface liquid water oceans beneath frozen crusts.

## Small Bodies: Asteroids, Comets, and the Kuiper Belt
The asteroid belt is a torus-shaped region between the orbits of Mars and Jupiter populated by rocky remnants from early planetary formation.
Comets are icy bodies originating from the Kuiper Belt and Oort Cloud that develop glowing comas and tails when solar radiation vaporizes volatile ices near the Sun.`;

export function MaterialUploader({
  onUploaded,
}: {
  onUploaded: (material: UploadedMaterialSummary) => void;
}) {
  const [tab, setTab] = useState<"file" | "text">("file");
  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUploaded, setLastUploaded] = useState<UploadedMaterialSummary | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pickFile = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["pdf", "docx", "txt", "md"].includes(ext)) {
      setError("Unsupported file format. Please choose a PDF, DOCX, or TXT file.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds the 10 MB upload limit.");
      return;
    }
    setSelectedFile(file);
    if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setUploading(true);
    try {
      let res: { material: UploadedMaterialSummary };
      if (tab === "file") {
        if (!selectedFile) {
          setError("Please select or drop a PDF, DOCX, or TXT file.");
          setUploading(false);
          return;
        }
        const fd = new FormData();
        fd.append("file", selectedFile);
        if (title.trim()) fd.append("title", title.trim());
        res = await apiFetch<{ material: UploadedMaterialSummary }>("/api/materials/upload", {
          method: "POST",
          body: fd,
        });
      } else {
        if (title.trim().length < 2) {
          setError("Please provide a title for your learning material.");
          setUploading(false);
          return;
        }
        if (text.trim().length < 200) {
          setError("Please enter at least 200 characters of educational text.");
          setUploading(false);
          return;
        }
        res = await apiFetch<{ material: UploadedMaterialSummary }>("/api/materials/upload", {
          method: "POST",
          body: JSON.stringify({ title: title.trim(), text: text.trim() }),
        });
      }
      setLastUploaded(res.material);
      setSelectedFile(null);
      setTitle("");
      setText("");
      onUploaded(res.material);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to process material");
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card className="p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">Submit Learning Material</h2>
          <p className="text-xs text-slate-400">
            Supports PDF, DOCX, TXT files (up to 10 MB) or direct text notes.
          </p>
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
          <button
            type="button"
            onClick={() => setTab("file")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "file" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            File Upload (PDF / DOCX / TXT)
          </button>
          <button
            type="button"
            onClick={() => setTab("text")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === "text" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Direct Text Input
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="mat-title" className="text-xs font-medium text-slate-300">
            Material Title
          </label>
          <Input
            id="mat-title"
            placeholder="e.g. Introduction to Cellular Respiration"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        {tab === "file" ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
              dragActive
                ? "border-amber-400 bg-amber-500/10"
                : "border-slate-700 bg-slate-900/50 hover:border-violet-500/70"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              className="hidden"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
            <UploadCloud className="h-10 w-10 text-violet-400 mb-3" />
            {selectedFile ? (
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-300">{selectedFile.name}</p>
                <p className="text-xs text-slate-400">
                  {formatBytes(selectedFile.size)} • Ready to extract text
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-sm font-medium text-slate-200">
                  Drag &amp; drop your document here, or click to browse
                </p>
                <p className="text-xs text-slate-400">Accepted formats: .PDF, .DOCX, .TXT (max 10 MB)</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="mat-text" className="text-xs font-medium text-slate-300">
                Educational Content ({text.length} chars, min 200)
              </label>
              <button
                type="button"
                onClick={() => {
                  setTitle("The Solar System and Planetary Science");
                  setText(SAMPLE_SOLAR_SYSTEM);
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Load Sample Astronomy Notes
              </button>
            </div>
            <Textarea
              id="mat-text"
              rows={8}
              placeholder="Paste lecture notes, textbook chapters, or structured study guides..."
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Button type="submit" variant="gold" disabled={uploading}>
            <FileUp className="h-4 w-4" />
            {uploading ? "Extracting Text..." : "Extract & Save Material"}
          </Button>
        </div>
      </form>

      {lastUploaded && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/30 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              Extracted: {lastUploaded.title}
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="emerald">{lastUploaded.sourceType}</Badge>
              <Badge>{lastUploaded.charCount.toLocaleString()} chars</Badge>
            </div>
          </div>
          {lastUploaded.preview && (
            <p className="line-clamp-3 rounded-lg bg-slate-950/60 p-2.5 text-xs text-slate-300 font-mono">
              {lastUploaded.preview}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

export function MaterialIcon() {
  return <FileText className="h-4 w-4 text-violet-400" />;
}
