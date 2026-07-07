import * as React from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { DemoModeBanner } from "@/components/layout/DemoModeBanner";

/**
 * Full application chrome: sidebar + topbar + demo banner + scrollable content.
 * Used by every authenticated/module page.
 */
export function AppShell({
  children,
  notice,
}: {
  children: React.ReactNode;
  notice?: string;
}) {
  return (
    <div className="flex h-screen overflow-hidden bg-surface-base">
      <Sidebar className="hidden lg:flex" />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <DemoModeBanner notice={notice} />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1400px] px-6 py-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

/**
 * CommandCenterLayout — an AppShell preset that also renders a PageHeader-style
 * region above the content. Kept as a thin convenience wrapper so pages can opt
 * into a consistent header rhythm.
 */
export function CommandCenterLayout({
  children,
  header,
  notice,
}: {
  children: React.ReactNode;
  header?: React.ReactNode;
  notice?: string;
}) {
  return (
    <AppShell notice={notice}>
      {header && <div className="mb-6">{header}</div>}
      {children}
    </AppShell>
  );
}
