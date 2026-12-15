"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Globe, Save, Trash2, UserCog } from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { apiFetch, ApiError } from "@/lib/api";
import { clearTemporaryStore } from "@/lib/local-store";
import { Badge, Button, Card, Input, Select } from "@/components/ui/primitives";
import type { Language } from "@/shared/schemas/api";

export function SettingsView() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const { lang, t, setLanguage } = useLanguage();

  const [username, setUsername] = useState(user?.username ?? "");
  const [primaryRole, setPrimaryRole] = useState<"PLAYER" | "CREATOR">(user?.primaryRole ?? "PLAYER");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(null), 3200);
  };

  const handleLanguageSelect = async (next: Language) => {
    setError(null);
    await setLanguage(next, true);
    flashSaved(next === "id" ? "Bahasa diubah ke Bahasa Indonesia!" : "Language switched to English!");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await apiFetch("/api/auth/settings", {
        method: "PATCH",
        body: JSON.stringify({
          username: username.trim(),
          primaryRole,
          preferredLanguage: lang,
        }),
      });
      await refresh();
      flashSaved(t.settings.savedMessage);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const languageOptions: Array<{
    code: Language;
    tag: string;
    label: string;
    sub: string;
  }> = [
    {
      code: "en",
      tag: "EN",
      label: t.settings.englishLabel,
      sub: t.settings.englishSub,
    },
    {
      code: "id",
      tag: "ID",
      label: t.settings.indonesianLabel,
      sub: t.settings.indonesianSub,
    },
  ];

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{t.settings.title}</h1>
        <p className="text-sm text-slate-400">{t.settings.subtitle}</p>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedMsg}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-950/50 p-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Language Selection Card */}
      <Card className="p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/20 text-amber-300">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">{t.settings.languageSection}</h2>
            <p className="text-xs text-slate-400">{t.settings.languageDesc}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 pt-1">
          {languageOptions.map((opt) => {
            const active = lang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => void handleLanguageSelect(opt.code)}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  active
                    ? "border-amber-400 bg-gradient-to-br from-violet-600/25 to-amber-500/10 shadow-lg shadow-violet-950/30"
                    : "border-slate-800 bg-slate-900/60 hover:border-violet-500/60"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl font-extrabold text-sm ${
                      active
                        ? "bg-amber-400 text-slate-950"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    {opt.tag}
                  </div>
                  <div>
                    <div className="font-bold text-white text-base">{opt.label}</div>
                    <div className="text-xs text-slate-400">{opt.sub}</div>
                  </div>
                </div>
                {active && <Badge tone="gold">{t.settings.activeBadge}</Badge>}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Profile Preferences Card */}
      {user && (
        <Card className="p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-600/20 text-violet-300">
              <UserCog className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-bold text-white">{t.settings.profileSection}</h2>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="settings-name" className="text-xs font-medium text-slate-300">
                  {t.settings.displayName}
                </label>
                <Input
                  id="settings-name"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-role" className="text-xs font-medium text-slate-300">
                  {t.settings.defaultWorkspace}
                </label>
                <Select
                  id="settings-role"
                  value={primaryRole}
                  onChange={(e) => setPrimaryRole(e.target.value as "PLAYER" | "CREATOR")}
                >
                  <option value="PLAYER">{t.settings.rolePlayerOption}</option>
                  <option value="CREATOR">{t.settings.roleCreatorOption}</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <Button type="submit" variant="gold" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? t.settings.saving : t.settings.saveButton}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Temporary Browser Storage Card */}
      <Card className="p-6 space-y-4 border-amber-500/25">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h2 className="text-base font-bold text-white">{t.settings.tempStorageTitle}</h2>
            <p className="text-xs text-slate-400">{t.settings.tempStorageDesc}</p>
          </div>
          <Button
            type="button"
            variant="danger"
            size="sm"
            onClick={async () => {
              if (!confirm(t.settings.clearCacheConfirm)) return;
              clearTemporaryStore();
              await refresh();
              router.push("/login");
            }}
          >
            <Trash2 className="h-4 w-4" />
            {t.settings.clearCacheBtn}
          </Button>
        </div>
      </Card>
    </div>
  );
}
