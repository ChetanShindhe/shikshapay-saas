"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Building2,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { WorkspaceAuthGate } from "@/components/ui/WorkspaceAuthGate";
import { useApp } from "@/context/AppContext";

const PRINCIPAL_NAV = [
  { href: "/principal", label: "Overview", icon: LayoutDashboard },
  { href: "/principal/marks", label: "Teachers Internal Marks", icon: ClipboardCheck },
  { href: "/principal/attendance", label: "Class-Wise Attendance", icon: CalendarCheck2 },
];

export function PrincipalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, showToast } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast({ title: "Signed out of Principal Portal", variant: "info" });
    router.push("/principal-login");
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {PRINCIPAL_NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/principal" ? pathname === "/principal" : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              active
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-300 hover:bg-slate-800 hover:text-white"
            }`}
          >
            <Icon className={`h-5 w-5 shrink-0 ${active ? "text-white" : "text-slate-400"}`} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <WorkspaceAuthGate requiredRole="principal">
      <div className="flex min-h-screen bg-slate-50 text-navy-900">
        <aside
          className={`no-print hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen bg-slate-900 text-white transition-all duration-200 ${
            collapsed ? "md:w-[76px]" : "md:w-64"
          }`}
        >
          <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
            <BrandLogo
              href="/"
              dark
              compact={collapsed}
              subtitle={collapsed ? undefined : "Principal Portal"}
            />
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          </div>

          {renderLinks()}

          <div className="border-t border-slate-800 p-3">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300 hover:bg-slate-800"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {mobileOpen && (
          <div className="no-print fixed inset-0 z-50 flex md:hidden">
            <div className="fixed inset-0 bg-navy-900/60" onClick={() => setMobileOpen(false)} />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-slate-900 text-white shadow-elevated">
              <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
                <BrandLogo href="/" dark subtitle="Principal Portal" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-300"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              {renderLinks(() => setMobileOpen(false))}
              <div className="border-t border-slate-800 p-3">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-rose-300 hover:bg-slate-800"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-2 min-w-0">
                <Building2 className="h-4 w-4 shrink-0 text-indigo-600" />
                <span className="truncate text-sm font-bold text-navy-900">
                  {user?.instituteName || "College Principal Portal"}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {user?.collegeCode && (
                <span className="hidden rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1 font-mono text-xs font-bold text-indigo-800 sm:inline-flex">
                  Code: {user.collegeCode}
                </span>
              )}
              <Link
                href="/"
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Home
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </WorkspaceAuthGate>
  );
}
