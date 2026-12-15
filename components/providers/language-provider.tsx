"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Language } from "@/shared/schemas/api";
import { dictionaries, type Dictionary } from "@/lib/i18n";
import { useAuth } from "./auth-provider";
import { apiFetch } from "@/lib/api";

const STORAGE_KEY = "mp_lang";

interface LanguageContextValue {
  lang: Language;
  t: Dictionary;
  setLanguage: (next: Language, persistServer?: boolean) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "en",
  t: dictionaries.en,
  setLanguage: async () => {},
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { user, refresh } = useAuth();
  const [lang, setLang] = useState<Language>("en");
  const [syncedUserKey, setSyncedUserKey] = useState<string>("");

  // Sync when authenticated user's preferredLanguage arrives or changes
  const incomingKey = user ? `${user.id}:${user.preferredLanguage ?? "en"}` : "";
  if (incomingKey && incomingKey !== syncedUserKey) {
    setSyncedUserKey(incomingKey);
    const preferred: Language = user?.preferredLanguage === "id" ? "id" : "en";
    setLang(preferred);
  }

  // Hydrate initial localStorage preference when unauthenticated
  useEffect(() => {
    if (user) {
      const preferred: Language = user.preferredLanguage === "id" ? "id" : "en";
      window.localStorage.setItem(STORAGE_KEY, preferred);
      return;
    }
    const timer = setTimeout(() => {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "id") {
        setLang(saved);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [user]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLanguage = useCallback(
    async (next: Language, persistServer = true) => {
      setLang(next);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
      if (persistServer && user) {
        await apiFetch("/api/auth/settings", {
          method: "PATCH",
          body: JSON.stringify({ preferredLanguage: next }),
        }).catch(() => {});
        await refresh();
      }
    },
    [user, refresh],
  );

  return (
    <LanguageContext.Provider value={{ lang, t: dictionaries[lang], setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
