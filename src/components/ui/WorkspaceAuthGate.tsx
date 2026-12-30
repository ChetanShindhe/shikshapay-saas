"use client";

import React from "react";
import Link from "next/link";
import { Database, Loader2, Lock, RefreshCw, Shield } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useApp } from "@/context/AppContext";
import { UserRole } from "@/types";

interface WorkspaceAuthGateProps {
  requiredRole: UserRole;
  children: React.ReactNode;
}

export function WorkspaceAuthGate({ requiredRole, children }: WorkspaceAuthGateProps) {
  const { authLoading, stateLoading, user, dbError, refreshState } = useApp();

  if (authLoading || (user && stateLoading && !dbError)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <p className="mt-3 text-sm font-semibold text-navy-900">
          Connecting to ShikshaPay &amp; MongoDB Atlas...
        </p>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-rose-200 bg-white p-7 shadow-card">
          <div className="flex items-center gap-3 text-rose-700">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-navy-900">MongoDB Atlas Connection Needed</h2>
              <p className="text-xs text-slate-500">Backend could not reach MongoDB Atlas</p>
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-rose-100 bg-rose-50/70 p-3.5 text-xs text-rose-800">
            {dbError}
          </div>

          <div className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600">
            <p className="font-semibold text-navy-900">Quick setup steps:</p>
            <p>
              1. Copy <code className="rounded bg-slate-100 px-1.5 py-0.5">backend/.env.example</code>{" "}
              to <code className="rounded bg-slate-100 px-1.5 py-0.5">backend/.env</code>.
            </p>
            <p>
              2. Paste your MongoDB Atlas connection string into{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5">MONGODB_URI</code> and whitelist
              your IP in MongoDB Atlas Network Access.
            </p>
            <p>
              3. Start the backend server (<code className="rounded bg-slate-100 px-1.5 py-0.5">npm run backend:dev</code>) and click Retry below.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => refreshState()}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Connection
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-card text-center">
          <div className="flex justify-center">
            <BrandLogo href="/" subtitle="MongoDB Atlas Backend" />
          </div>
          <div className="mx-auto mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy-900">
            {requiredRole === "admin"
              ? "Restricted Super Admin Area"
              : requiredRole === "principal"
                ? "College Principal Portal"
                : "Sign in to Teacher Workspace"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {requiredRole === "admin"
              ? "Only authorized Super Admin accounts can access this panel."
              : requiredRole === "principal"
                ? "Sign in with your College Principal account to view teachers' internal marks and class-wise attendance."
                : "This workspace is backed by Node.js APIs and MongoDB Atlas with JWT authentication."}
          </p>

          <div className="mt-6 space-y-3">
            <Link
              href={
                requiredRole === "admin"
                  ? "/creator-login"
                  : requiredRole === "principal"
                    ? "/principal-login"
                    : "/login"
              }
              className={`block w-full rounded-xl px-4 py-2.5 text-sm font-semibold ${
                requiredRole === "admin"
                  ? "bg-navy-900 text-white hover:bg-navy-800"
                  : requiredRole === "principal"
                    ? "bg-indigo-600 text-white hover:bg-indigo-700"
                    : "bg-teal-600 text-white hover:bg-teal-700"
              }`}
            >
              {requiredRole === "admin"
                ? "Sign in on App Creator Login Page"
                : requiredRole === "principal"
                  ? "Sign in on Principal Login Page"
                  : "Sign in / Create Account"}
            </Link>

            {(requiredRole === "admin" || requiredRole === "principal") && (
              <Link
                href="/"
                className="block w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to Home
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (requiredRole !== user.role && !(requiredRole === "teacher" && user.role === "admin")) {
    const loginTarget =
      requiredRole === "admin"
        ? "/creator-login"
        : requiredRole === "principal"
          ? "/principal-login"
          : "/login";
    const backHref =
      user.role === "admin" ? "/admin" : user.role === "principal" ? "/principal" : "/dashboard";
    const backLabel =
      user.role === "admin"
        ? "Back to Super Admin"
        : user.role === "principal"
          ? "Back to Principal Portal"
          : "Back to Teacher Dashboard";
    const roleLabel =
      requiredRole === "admin"
        ? "Super Admin"
        : requiredRole === "principal"
          ? "College Principal"
          : "Teacher";

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-7 shadow-card text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy-900">Access Denied</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            This page is restricted to {roleLabel} accounts only. You are currently signed in as{" "}
            <span className="font-semibold text-navy-900">
              {user.username || user.email || user.name}
            </span>.
          </p>
          <div className="mt-6 space-y-2.5">
            <Link
              href={loginTarget}
              className="block w-full rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Sign in as {roleLabel}
            </Link>
            <Link
              href={backHref}
              className="block w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {backLabel}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
