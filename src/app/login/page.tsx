"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, UseFormRegisterReturn } from "react-hook-form";
import { AlertTriangle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2, Lock, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

interface LoginValues {
  emailOrPhone: string;
  password: string;
}

interface RegisterValues {
  name: string;
  email: string;
  phone: string;
  instituteName: string;
  city: string;
  password: string;
}

function PasswordField({
  label,
  registration,
  error,
  visible,
  onToggle,
}: {
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      <div className="relative mt-1.5">
        <input
          type={visible ? "text" : "password"}
          {...registration}
          className="w-full rounded-xl border border-slate-200 py-2.5 pl-3.5 pr-10 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? "Hide password" : "Show password"}
          title={visible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 transition-colors hover:text-slate-600"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const { login, registerAccount, showToast } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendStatusError, setBackendStatusError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [nextPath, setNextPath] = useState<string | null>(null);
  const [selectedDemoRole, setSelectedDemoRole] = useState<"teacher" | "admin">("teacher");

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginValues>({
    defaultValues: {
      emailOrPhone: "rajesh.kulkarni@brightminds.in",
      password: "demo-password-123",
    },
  });

  const {
    register: regField,
    handleSubmit: handleRegSubmit,
    formState: { errors: regErrors },
  } = useForm<RegisterValues>();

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
    checkBackendHealth();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const roleParam = params.get("role");
      const nextParam = params.get("next");
      if (roleParam === "admin") {
        setSelectedDemoRole("admin");
        setValue("emailOrPhone", "admin@shikshapay.in");
        setValue("password", "demo-password-123");
      }
      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        setNextPath(nextParam);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectLoginRole = (role: "teacher" | "admin") => {
    setSelectedDemoRole(role);
    setValue(
      "emailOrPhone",
      role === "admin" ? "admin@shikshapay.in" : "rajesh.kulkarni@brightminds.in"
    );
    setValue("password", "demo-password-123");
    setAuthError(null);
  };

  const onLoginSubmit = async (values: LoginValues) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const authedUser = await login({
        emailOrPhone: values.emailOrPhone,
        password: values.password,
      });
      showToast({
        title: `Welcome back, ${authedUser.name}!`,
        description: "Authenticated with MongoDB Atlas.",
        variant: "success",
      });
      router.push(nextPath || (authedUser.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const onRegisterSubmit = async (values: RegisterValues) => {
    setAuthError(null);
    setSubmitting(true);
    try {
      const newUser = await registerAccount(values);
      showToast({
        title: "Account created!",
        description: `Welcome ${newUser.name}. Your 14-day trial workspace is ready.`,
        variant: "success",
      });
      router.push("/dashboard");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <BrandLogo href="/" subtitle="Tuition & AutoPay SaaS" />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-navy-900">
              {mode === "login" ? "Sign in to ShikshaPay" : "Create Teacher Account"}
            </h1>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setShowPassword(false);
                setMode((m) => (m === "login" ? "register" : "login"));
              }}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              {mode === "login" ? "New Tutor? Register" : "Back to Sign In"}
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {mode === "login"
              ? "Authenticated via Node.js JWT cookies and MongoDB Atlas."
              : "Start your 14-day trial coaching workspace in MongoDB Atlas."}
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

          {mode === "login" ? (
            <form onSubmit={handleSubmit(onLoginSubmit)} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => selectLoginRole("teacher")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    selectedDemoRole === "teacher"
                      ? "bg-white text-navy-900 shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  Teacher Login
                </button>
                <button
                  type="button"
                  onClick={() => selectLoginRole("admin")}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    selectedDemoRole === "admin"
                      ? "bg-white text-purple-800 shadow-sm"
                      : "text-slate-600 hover:text-navy-900"
                  }`}
                >
                  App Creator / Admin
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email or Mobile
                </label>
                <input
                  {...register("emailOrPhone", { required: "Email or mobile is required" })}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.emailOrPhone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.emailOrPhone.message}</p>
                )}
              </div>

              <PasswordField
                label="Password"
                registration={register("password", { required: "Password is required" })}
                error={errors.password?.message}
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700 disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Continue to Dashboard
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegSubmit(onRegisterSubmit)} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Full Name *</label>
                <input
                  {...regField("name", { required: "Name is required" })}
                  placeholder="e.g. Prof. Meenakshi Iyer"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                />
                {regErrors.name && (
                  <p className="mt-1 text-xs text-rose-600">{regErrors.name.message}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Email *</label>
                  <input
                    type="email"
                    {...regField("email", { required: "Email is required" })}
                    placeholder="you@institute.in"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.email && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.email.message}</p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Mobile *</label>
                  <input
                    {...regField("phone", {
                      required: "Mobile is required",
                      pattern: { value: /^[6-9]\d{9}$/, message: "10-digit Indian mobile" },
                    })}
                    placeholder="9820123456"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.phone && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.phone.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Institute Name *
                  </label>
                  <input
                    {...regField("instituteName", { required: "Institute name is required" })}
                    placeholder="e.g. Vidya Academy"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">City</label>
                  <input
                    {...regField("city")}
                    placeholder="e.g. Pune"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <PasswordField
                label="Password (min 6 chars) *"
                registration={regField("password", {
                  required: "Password is required",
                  minLength: { value: 6, message: "Minimum 6 characters" },
                })}
                error={regErrors.password?.message}
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
              />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Create Workspace
              </button>
            </form>
          )}

          <div className="mt-6 rounded-xl border border-teal-100 bg-teal-50/70 p-3.5 text-xs text-teal-900">
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-teal-600" />
              Want to preview the Parent View?
            </div>
            <p className="mt-1 text-teal-800/80">
              Parents don&apos;t need a login.{" "}
              <Link href="/parent/demo-aarav-sharma" className="font-semibold underline">
                Open Parent Action Portal →
              </Link>
            </p>
          </div>
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-teal-600" />
          Powered by Next.js Node.js APIs &amp; MongoDB Atlas
        </p>
      </div>
    </div>
  );
}
