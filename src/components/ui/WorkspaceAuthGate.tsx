"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Database, Loader2, Lock, RefreshCw, Shield } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useApp } from "@/context/AppContext";
import { UserRole } from "@/types";

interface WorkspaceAuthGateProps {
  requiredRole: UserRole;
  children: React.ReactNode;
}

export function WorkspaceAuthGate({ requiredRole, children }: WorkspaceAuthGateProps) {
  const { authLoading, stateLoading, user, dbError, login, refreshState, showToast } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  const handleDemoTeacherSignIn = async () => {
    setSigningIn(true);
    try {
      await login({
        emailOrPhone: "rajesh.kulkarni@brightminds.in",
        password: "demo-password-123",
      });
      showToast({
        title: "Signed in as Teacher",
        description: "Connected to MongoDB Atlas workspace.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Sign in failed",
        description: err instanceof Error ? err.message : "Could not connect to backend.",
        variant: "error",
      });
    } finally {
      setSigningIn(false);
    }
  };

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
              : "Sign in to Teacher Workspace"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500">
            {requiredRole === "admin"
              ? "Only authorized Super Admin accounts can access this panel."
              : "This workspace is backed by Node.js APIs and MongoDB Atlas with JWT authentication."}
          </p>

          <div className="mt-6 space-y-3">
            {requiredRole === "teacher" && (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleDemoTeacherSignIn}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
              >
                {signingIn ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                Continue as Demo Teacher
              </button>
            )}

            <Link
              href="/login"
              className={`block w-full rounded-xl px-4 py-2.5 text-sm font-semibold ${
                requiredRole === "admin"
                  ? "bg-navy-900 text-white hover:bg-navy-800"
                  : "border border-slate-200 bg-white text-navy-900 hover:bg-slate-50"
              }`}
            >
              {requiredRole === "admin"
                ? "Sign in with Super Admin Credentials"
                : "Sign in with Email / Create Account"}
            </Link>

            {requiredRole === "admin" && (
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

  if (requiredRole === "admin" && user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-7 shadow-card text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy-900">Access Denied</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            This page is restricted to Super Admin accounts only. You are currently signed in as{" "}
            <span className="font-semibold text-navy-900">{user.email}</span>.
          </p>
          <div className="mt-6">
            <Link
              href="/dashboard"
              className="block w-full rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
            >
              Back to Teacher Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
