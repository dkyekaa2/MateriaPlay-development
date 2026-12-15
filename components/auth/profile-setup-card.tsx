"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield, User } from "lucide-react";
import { ProfileSchema } from "@/shared/schemas/api";
import type { z } from "zod";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth, type SessionUser } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Button, Card, Input, Select } from "@/components/ui/primitives";
import { LanguageSwitcher } from "@/components/ui/language-switcher";

type ProfileForm = z.input<typeof ProfileSchema>;

export function ProfileSetupCard() {
  const router = useRouter();
  const { refresh } = useAuth();
  const { lang, t } = useLanguage();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: { username: "", primaryRole: "PLAYER" },
  });

  const createProfile = async (values: ProfileForm) => {
    setServerError(null);
    try {
      const { user } = await apiFetch<{ user: SessionUser }>("/api/auth/profile", {
        method: "POST",
        body: JSON.stringify({ ...values, preferredLanguage: lang }),
      });
      await refresh();
      router.push(user.primaryRole === "CREATOR" ? "/creator" : "/player");
    } catch (err) {
      setServerError(
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not save local profile",
      );
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md p-6 sm:p-8 space-y-6">
        <div className="flex justify-end">
          <LanguageSwitcher />
        </div>

        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-amber-500">
              <Shield className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-white">MateriaPlay</span>
          </Link>
          <h1 className="text-2xl font-bold text-white">{t.auth.welcomeBack}</h1>
          <p className="text-sm text-slate-400">{t.auth.loginSub}</p>
        </div>

        {serverError && (
          <div role="alert" className="rounded-xl border border-rose-500/40 bg-rose-950/60 p-3 text-sm text-rose-200">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(createProfile)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="username" className="text-xs font-medium text-slate-300">
              {t.auth.username}
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                id="username"
                className="pl-9"
                placeholder={t.auth.usernamePlaceholder}
                {...register("username")}
              />
            </div>
            {errors.username && <p className="text-xs text-rose-400">{errors.username.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="primaryRole" className="text-xs font-medium text-slate-300">
              {t.auth.defaultWorkspace}
            </label>
            <Select id="primaryRole" {...register("primaryRole")}>
              <option value="PLAYER">{t.settings.rolePlayerOption}</option>
              <option value="CREATOR">{t.settings.roleCreatorOption}</option>
            </Select>
          </div>

          <Button type="submit" variant="gold" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t.auth.entering : t.auth.enterBtn}
          </Button>
        </form>
      </Card>
    </div>
  );
}
