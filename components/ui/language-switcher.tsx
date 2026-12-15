"use client";

import React from "react";
import { Globe } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLanguage } = useLanguage();

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        "inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1 text-xs",
        className,
      )}
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-slate-400" />
      <button
        type="button"
        onClick={() => void setLanguage("en")}
        className={cn(
          "rounded-lg px-2 py-1 font-semibold transition-colors cursor-pointer",
          lang === "en" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-slate-200",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => void setLanguage("id")}
        className={cn(
          "rounded-lg px-2 py-1 font-semibold transition-colors cursor-pointer",
          lang === "id" ? "bg-violet-600 text-white" : "text-slate-400 hover:text-slate-200",
        )}
      >
        ID
      </button>
    </div>
  );
}
