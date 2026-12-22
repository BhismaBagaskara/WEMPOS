"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { LogOut, TrendingUp } from "lucide-react";
import type { SessionUser } from "@/lib/types";

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  mobilePrimary?: boolean;
}

interface AppShellProps {
  user: SessionUser;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  storageMode?: "postgres" | "local";
  children: React.ReactNode;
}

export default function AppShell({
  user,
  navItems,
  activeTab,
  onSelectTab,
  storageMode,
  children,
}: AppShellProps) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const mobileItems = navItems.filter((n) => n.mobilePrimary).slice(0, 4);

  return (
    <div className="min-h-screen flex bg-[#F4F6FA]">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 via-blue-500 to-brand-red p-[2px]">
            <div className="w-full h-full rounded-[10px] bg-white flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-brand-red" strokeWidth={2.5} />
            </div>
          </div>
          <div>
            <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
              Wem<span className="text-brand-red">Pos</span>
            </div>
            <div className="text-[10px] font-medium text-slate-400 mt-0.5">
              {user.role === "SUPERVISOR" ? "Supervisor Console" : "Salesman Portal"}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-brand-red text-white shadow-sm shadow-brand-red/25"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="rounded-xl bg-slate-50 border border-slate-100 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 truncate">
                {user.name}
              </span>
              <span
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                  user.role === "SUPERVISOR"
                    ? "bg-red-100 text-brand-red"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {user.role === "SUPERVISOR" ? "SPV" : user.tipe || "TO"}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
              {user.employeeId}
            </div>
            {storageMode && (
              <div className="mt-2 inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    storageMode === "postgres" ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                {storageMode === "postgres"
                  ? "Cloud Postgres (Vercel)"
                  : "Local Store (Dev)"}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 py-2 text-xs font-semibold text-slate-600 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-white/95 backdrop-blur border-b border-slate-200/80">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-brand-red flex items-center justify-center">
              <TrendingUp className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              Wem<span className="text-brand-red">Pos</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">
              {user.employeeId}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Logout"
              className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 lg:p-7 pb-24 lg:pb-10 max-w-[1600px] w-full mx-auto min-w-0">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (FieldCommander style) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))` }}>
          {mobileItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center py-2.5 gap-1 transition ${
                  active ? "text-brand-red" : "text-slate-400 hover:text-slate-600"
                }`}
              >
                <div
                  className={`px-3 py-0.5 rounded-full transition ${
                    active ? "bg-red-50" : ""
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold leading-none">
                  {item.shortLabel || item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
