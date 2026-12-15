"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export interface SessionUser {
  id: string;
  username: string;
  primaryRole: "CREATOR" | "PLAYER";
  preferredLanguage?: "en" | "id";
  character?: { id: string; name: string; level: number } | null;
}

export interface GenerationModeInfo {
  provider: string;
  demo: boolean;
  model: string | null;
}

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  mode: GenerationModeInfo;
  refresh: () => Promise<SessionUser | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  mode: { provider: "demo", demo: true, model: null },
  refresh: async () => null,
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<GenerationModeInfo>({ provider: "demo", demo: true, model: null });

  const refresh = useCallback(async () => {
    try {
      const [{ user: me }, health] = await Promise.all([
        apiFetch<{ user: SessionUser }>("/api/auth/me"),
        apiFetch<{ aiProvider: string; demoMode: boolean }>("/api/health").catch(() => ({
          aiProvider: "demo",
          demoMode: true,
        })),
      ]);
      setUser(me);
      setMode({ provider: health.aiProvider, demo: health.demoMode, model: null });
      return me;
    } catch {
      setUser(null);
      try {
        const health = await apiFetch<{ aiProvider: string; demoMode: boolean }>("/api/health");
        setMode({ provider: health.aiProvider, demo: health.demoMode, model: null });
      } catch {
        // backend still starting
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch<{ user: SessionUser }>("/api/auth/me").catch(() => null),
      apiFetch<{ aiProvider: string; demoMode: boolean }>("/api/health").catch(() => ({
        aiProvider: "demo",
        demoMode: true,
      })),
    ]).then(([meRes, health]) => {
      if (!active) return;
      setUser(meRes ? meRes.user : null);
      setMode({ provider: health.aiProvider, demo: health.demoMode, model: null });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, mode, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
