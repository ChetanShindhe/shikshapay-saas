"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Crown,
  GraduationCap,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { getNoAutofillProps, PasswordField } from "@/components/auth/AuthInputs";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

interface CreatorLoginValues {
  creatorUser: string;
  creatorSecret: string;
}

const EMPTY_CREATOR_VALUES: CreatorLoginValues = {
  creatorUser: "",
  creatorSecret: "",
};

export default function AppCreatorLoginPage() {
  const router = useRouter();
  const { login, showToast } = useApp();
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendStatusError, setBackendStatusError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [inputsEditable, setInputsEditable] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreatorLoginValues>({
    defaultValues: EMPTY_CREATOR_VALUES,
  });

  const checkBackendHealth = async () => {
    setCheckingHealth(true);
    try {
      await apiFetch("/api/health");
      setBackendStatusError(null);
    } catch (err) {
      setBackendStatusError(
        err instanceof Error
          ? err.message
          : "Backend server on http://localhost:5000 is not reachable."
      );
    } finally {
      setCheckingHealth(false);
    }
  };

  useEffect(() => {
    setInputsEditable(false);
    reset(EMPTY_CREATOR_VALUES);
    checkBackendHealth();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        setNextPath(nextParam);
      }
    }
  }, []);

  const onSubmit = async (values: CreatorLoginValues) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const authedUser = await login({
        username: values.creatorUser,
        password: values.creatorSecret,
        expectedRole: "admin",
      });
      showToast({
        title: `Welcome, ${authedUser.name}`,
        description: "Signed in to App Creator control.",
        variant: "success",
      });
      router.push(nextPath || "/admin");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "App Creator sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-navy-900 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <BrandLogo href="/" dark subtitle="App Creator Portal" />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-7 shadow-elevated sm:p-8">
          <div className="flex items-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-[11px] font-bold text-purple-800">
              <Crown className="h-3.5 w-3.5" />
              App Creator Only
            </span>
          </div>

          <h1 className="mt-3 text-xl font-bold text-navy-900">App Creator Sign In</h1>
          <p className="mt-1 text-sm text-slate-500">
            Private owner login to upload your payment QR code, manage SaaS plans, and monitor institutes.
          </p>

          {backendStatusError && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-semibold">Backend / MongoDB Setup Needed</p>
                    <p className="mt-1 leading-relaxed text-amber-800">{backendStatusError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={checkingHealth}
                  onClick={checkBackendHealth}
                  title="Retry health check"
                  className="shrink-0 rounded-lg border border-amber-300 bg-white p-1.5 text-amber-800 hover:bg-amber-100"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingHealth ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>
          )}

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          <form
            key="creator-login-form"
            onSubmit={handleSubmit(onSubmit)}
            autoComplete="off"
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="creator-signin-user"
                className="block text-xs font-semibold text-slate-700"
              >
                App Creator Username
              </label>
              <input
                id="creator-signin-user"
                {...register("creatorUser", { required: "App Creator username is required" })}
                placeholder="Enter creator username"
                autoComplete="off"
                {...getNoAutofillProps(inputsEditable, () => setInputsEditable(true))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20"
              />
              {errors.creatorUser && (
                <p className="mt-1 text-xs text-rose-600">{errors.creatorUser.message}</p>
              )}
            </div>

            <PasswordField
              id="creator-signin-key"
              label="Password"
              placeholder="Enter creator password"
              registration={register("creatorSecret", { required: "Password is required" })}
              error={errors.creatorSecret?.message}
              visible={showPassword}
              onToggle={() => setShowPassword((v) => !v)}
              autoComplete="new-password"
              editable={inputsEditable}
              onUnlock={() => setInputsEditable(true)}
              focusRingClass="focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20"
            />

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-800 disabled:opacity-70"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              Sign in as App Creator
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-purple-400" />
          Restricted to App Creator / Super Admin account only
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-teal-400/30 bg-teal-500/15 px-4 py-2.5 text-xs font-semibold text-teal-200 transition-colors hover:border-teal-400/50 hover:bg-teal-500/25"
          >
            <GraduationCap className="h-4 w-4 text-teal-300" />
            Teacher Portal Login
          </Link>
          <Link
            href="/principal-login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-2.5 text-xs font-semibold text-indigo-200 transition-colors hover:border-indigo-400/50 hover:bg-indigo-500/25"
          >
            <Building2 className="h-4 w-4 text-indigo-300" />
            Principal Portal Login
          </Link>
        </div>
      </div>
    </div>
  );
}
