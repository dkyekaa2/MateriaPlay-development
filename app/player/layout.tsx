import React from "react";
import { AppShell } from "@/components/layout/app-shell";

export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return <AppShell section="player">{children}</AppShell>;
}
