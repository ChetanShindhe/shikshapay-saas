"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Repeat,
  Settings,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { WorkspaceAuthGate } from "@/components/ui/WorkspaceAuthGate";
import { useApp } from "@/context/AppContext";
import { getInitials } from "@/lib/format";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/attendance", label: "Attendance", icon: CalendarCheck2 },
  { href: "/dashboard/attendance-percentage", label: "Attendance %", icon: BarChart3 },
  { href: "/dashboard/students", label: "Students", icon: Users },
  { href: "/dashboard/batches", label: "Batches", icon: Layers },
  { href: "/dashboard/timetable", label: "Weekly Timetable", icon: Clock },
  { href: "/dashboard/fees", label: "Fee Management", icon: IndianRupee },
  { href: "/dashboard/autopay", label: "AutoPay Mandates", icon: Repeat },
  { href: "/dashboard/whatsapp", label: "WhatsApp Notifications", icon: MessageSquare },
  { href: "/dashboard/reports", label: "Reports", icon: BarChart3 },
  { href: "/dashboard/billing", label: "Subscription & Billing", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function TeacherShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { settings, subscription, plans, students, showToast, logout, user } = useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activePlan = plans.find((p) => p.id === subscription.planId);

  const handleLogout = async () => {
    await logout();
    showToast({
      title: "Logged out",
      description: "You have been signed out of the Teacher Dashboard.",
      variant: "info",
    });
    router.push("/login");
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
              active
                ? "bg-teal-50 text-teal-700 shadow-sm ring-1 ring-teal-200/70"
                : "text-slate-600 hover:bg-slate-100 hover:text-navy-900"
            }`}
          >
            <Icon
              className={`h-5 w-5 shrink-0 ${
                active ? "text-teal-600" : "text-slate-400 group-hover:text-slate-600"
              }`}
            />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <WorkspaceAuthGate requiredRole="teacher">
      <div className="flex min-h-screen bg-slate-50 text-navy-900">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print hidden md:flex md:flex-col md:sticky md:top-0 md:h-screen border-r border-slate-200/80 bg-white transition-all duration-200 ${
          collapsed ? "md:w-[76px]" : "md:w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
          <BrandLogo href="/" compact={collapsed} subtitle={collapsed ? undefined : "Teacher Workspace"} />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {renderLinks()}

        <div className="border-t border-slate-100 p-3 space-y-2">
          {!collapsed && activePlan && (
            <Link
              href="/dashboard/billing"
              className="block rounded-xl border border-teal-100 bg-teal-50/70 p-3 transition-colors hover:bg-teal-50"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-teal-800">{activePlan.name}</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-teal-700">
                  {subscription.status}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-teal-700/80">
                {subscription.whatsappUsedThisMonth} / {activePlan.whatsappLimit} WA alerts used
              </p>
            </Link>
          )}

          <button
            type="button"
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-navy-900/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-4">
              <BrandLogo href="/" subtitle="Teacher Workspace" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
            <div className="border-t border-slate-100 p-3 space-y-2">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-5 w-5" />
                <span>Logout</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 md:pb-0">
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
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-navy-900">
                {settings.instituteName || user?.instituteName || "My Institute"}
              </p>
              <p className="hidden text-xs text-slate-500 sm:block">
                {settings.instituteCity || ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {students.length > 0 && (
              <Link
                href={`/parent/${students[0].slug}`}
                className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:inline-flex"
              >
                Parent Portal
              </Link>
            )}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="hidden rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 lg:inline-flex"
              >
                Super Admin
              </Link>
            )}
            <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50 px-2.5 py-1.5">
              {settings.teacherPhotoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={settings.teacherPhotoUrl}
                  alt={user?.name ?? settings.teacherName}
                  className="h-7 w-7 rounded-full object-cover border border-slate-200"
                />
              ) : (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                  {getInitials(user?.name ?? settings.teacherName)}
                </span>
              )}
              <span className="hidden text-xs font-semibold text-navy-900 sm:inline">
                {user?.name ?? settings.teacherName}
              </span>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Bottom Quick Nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-slate-200 bg-white/95 py-1.5 backdrop-blur md:hidden">
        {[
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/dashboard/attendance", label: "Attend", icon: CalendarCheck2 },
          { href: "/dashboard/students", label: "Students", icon: Users },
          { href: "/dashboard/fees", label: "Fees", icon: IndianRupee },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium ${
                active ? "text-teal-600" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium text-slate-500"
        >
          <Menu className="h-5 w-5" />
          <span>More</span>
        </button>
      </nav>
    </div>
    </WorkspaceAuthGate>
  );
}
