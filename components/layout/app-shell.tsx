"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Backpack,
  BarChart3,
  BookOpen,
  Compass,
  FileText,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Shield,
  Sparkles,
  Swords,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/providers/auth-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Badge, Button } from "@/components/ui/primitives";
import { LanguageSwitcher } from "@/components/ui/language-switcher";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="space-y-1">
      {items.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/creator" || item.href === "/player"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-gradient-to-r from-violet-600/30 to-purple-600/15 text-amber-300 border border-violet-500/40"
                : "text-slate-300 hover:bg-slate-800/70 hover:text-white",
            )}
          >
            <Icon className={cn("h-4 w-4", active ? "text-amber-400" : "text-slate-400")} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  section,
  children,
}: {
  section: "creator" | "player";
  children: React.ReactNode;
}) {
  const { user, loading, mode, logout } = useAuth();
  const { t } = useLanguage();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  const creatorNav: NavItem[] = [
    { href: "/creator", label: t.nav.dashboard, icon: LayoutDashboard },
    { href: "/creator/worlds", label: t.nav.myWorlds, icon: Compass },
    { href: "/creator/worlds/new", label: t.nav.createNewWorld, icon: PlusCircle },
    { href: "/creator/materials", label: t.nav.materialLibrary, icon: FileText },
    { href: "/creator/analytics", label: t.nav.analytics, icon: BarChart3 },
    { href: "/creator/settings", label: t.nav.settings, icon: Settings },
  ];

  const playerNav: NavItem[] = [
    { href: "/player", label: t.nav.gameLibrary, icon: Gamepad2 },
    { href: "/player/character", label: t.nav.characterProfile, icon: User },
    { href: "/player/adventures", label: t.nav.myAdventures, icon: Swords },
    { href: "/player/stats", label: t.nav.learningStats, icon: BookOpen },
    { href: "/player/inventory", label: t.nav.inventory, icon: Backpack },
    { href: "/player/settings", label: t.nav.settings, icon: Settings },
  ];

  const navItems = section === "creator" ? creatorNav : playerNav;

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300">
          <Sparkles className="h-5 w-5 animate-pulse text-amber-400" />
          <span>{t.common.loading}</span>
        </div>
      </div>
    );
  }

  const sidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <Link href="/" className="flex items-center gap-3 px-2" onClick={onNavigate}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-amber-500 shadow-lg shadow-violet-950/60">
            <Shield className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-bold tracking-tight text-white">MateriaPlay</div>
            <div className="text-[11px] uppercase tracking-wider text-amber-400/90">
              {section === "creator" ? t.common.creatorStudio : t.common.playerRealm}
            </div>
          </div>
        </Link>

        {/* Unified role switcher */}
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-900/90 p-1">
          <Link
            href="/player"
            onClick={onNavigate}
            className={cn(
              "rounded-lg py-1.5 text-center text-xs font-semibold transition-colors",
              section === "player"
                ? "bg-violet-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            {t.common.player}
          </Link>
          <Link
            href="/creator"
            onClick={onNavigate}
            className={cn(
              "rounded-lg py-1.5 text-center text-xs font-semibold transition-colors",
              section === "creator"
                ? "bg-violet-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200",
            )}
          >
            {t.common.creator}
          </Link>
        </div>

        <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-slate-900/50" />}>
          <NavLinks items={navItems} onNavigate={onNavigate} />
        </Suspense>
      </div>

      <div className="space-y-3 border-t border-slate-800/90 pt-4">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            {t.nav.settings}
          </span>
          <LanguageSwitcher />
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-sm font-medium text-slate-100">@{user.username}</span>
            <Badge tone={mode.demo ? "gold" : "emerald"}>
              {mode.demo ? t.common.demoMode : `AI: ${mode.provider}`}
            </Badge>
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-400">localStorage</p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-slate-400 hover:text-rose-300"
          onClick={async () => {
            await logout();
            router.push("/");
          }}
        >
          <LogOut className="h-4 w-4" />
          {t.common.signOut}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-slate-800/80 bg-[#0a1023]/95 backdrop-blur">
        {sidebarContent()}
      </aside>

      {/* Mobile header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#0a1023]/95 px-4 py-3 backdrop-blur lg:hidden">
        <Link href="/" className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-amber-400" />
          <span className="font-bold text-white">MateriaPlay</span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <Badge tone={mode.demo ? "gold" : "emerald"}>
            {mode.demo ? t.common.demoMode : t.common.liveAi}
          </Badge>
          <button
            type="button"
            aria-label="Toggle navigation"
            onClick={() => setDrawerOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-200 hover:bg-slate-800"
          >
            {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-50 w-72 bg-[#0a1023] border-r border-slate-800">
            {sidebarContent(() => setDrawerOpen(false))}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col lg:pl-64">
        {mode.demo && (
          <div className="border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs text-amber-200">
            <span className="font-semibold text-amber-300">{t.common.demoBannerTitle}</span>{" "}
            {t.common.demoBannerBody}
          </div>
        )}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
