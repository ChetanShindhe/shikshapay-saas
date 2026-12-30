"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { getNoAutofillProps, PasswordField } from "@/components/auth/AuthInputs";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";

interface LoginValues {
  loginUser: string;
  loginSecret: string;
}

interface RegisterValues {
  regFullName: string;
  regHandle: string;
  regEmail?: string;
  regPhone?: string;
  regOrg: string;
  regCity: string;
  regSecret: string;
}

const EMPTY_LOGIN_VALUES: LoginValues = {
  loginUser: "",
  loginSecret: "",
};

const EMPTY_REG_VALUES: RegisterValues = {
  regFullName: "",
  regHandle: "",
  regOrg: "",
  regCity: "",
  regEmail: "",
  regPhone: "",
  regSecret: "",
};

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
  const [registeredMessage, setRegisteredMessage] = useState<string | null>(null);
  const [loginInputsEditable, setLoginInputsEditable] = useState(false);
  const [regInputsEditable, setRegInputsEditable] = useState(false);

  const {
    register,
    handleSubmit,
    reset: resetLogin,
    formState: { errors },
  } = useForm<LoginValues>({
    defaultValues: EMPTY_LOGIN_VALUES,
  });

  const {
    register: regField,
    handleSubmit: handleRegSubmit,
    reset: resetReg,
    formState: { errors: regErrors },
  } = useForm<RegisterValues>({
    defaultValues: EMPTY_REG_VALUES,
  });

  const clearAuthForms = () => {
    setLoginInputsEditable(false);
    setRegInputsEditable(false);
    resetLogin(EMPTY_LOGIN_VALUES);
    resetReg(EMPTY_REG_VALUES);
  };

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
    clearAuthForms();
    checkBackendHealth();
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const nextParam = params.get("next");
      const modeParam = params.get("mode");
      if (modeParam === "register" || modeParam === "signup") {
        setMode("register");
      }
      if (nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")) {
        setNextPath(nextParam);
      }
    }
  }, []);

  const onLoginSubmit = async (values: LoginValues) => {
    setAuthError(null);
    setRegisteredMessage(null);
    setSubmitting(true);
    try {
      const authedUser = await login({
        username: values.loginUser,
        password: values.loginSecret,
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
    setRegisteredMessage(null);
    setSubmitting(true);
    try {
      const newUser = await registerAccount({
        name: values.regFullName,
        username: values.regHandle,
        instituteName: values.regOrg,
        city: values.regCity,
        email: values.regEmail,
        phone: values.regPhone,
        password: values.regSecret,
      });
      clearAuthForms();
      setShowPassword(false);
      setMode("login");
      setRegisteredMessage(
        `Account created for ${newUser.name}! Sign in below with username "${newUser.username}".`
      );
      router.replace("/login");
      showToast({
        title: "Account created!",
        description: `Welcome ${newUser.name}. Please sign in to open your dashboard.`,
        variant: "success",
      });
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-bold text-navy-900">
              {mode === "login" ? "Sign in to ShikshaPay" : "Create Teacher Account"}
            </h1>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setRegisteredMessage(null);
                setShowPassword(false);
                clearAuthForms();
                setMode((m) => (m === "login" ? "register" : "login"));
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 shadow-sm transition-colors hover:border-teal-300 hover:bg-teal-100"
            >
              {mode === "login" ? (
                <>
                  <UserPlus className="h-3.5 w-3.5 text-teal-700" />
                  New Tutor? Register
                </>
              ) : (
                <>
                  <ArrowRight className="h-3.5 w-3.5 text-teal-700" />
                  Back to Sign In
                </>
              )}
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

          {registeredMessage && mode === "login" && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{registeredMessage}</span>
            </div>
          )}

          {authError && (
            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {authError}
            </div>
          )}

          {mode === "login" ? (
            <form key="login-form" onSubmit={handleSubmit(onLoginSubmit)} autoComplete="off" className="mt-5 space-y-4">
              <div>
                <label htmlFor="shiksha-signin-user" className="block text-xs font-semibold text-slate-700">
                  Username
                </label>
                <input
                  id="shiksha-signin-user"
                  {...register("loginUser", { required: "Username is required" })}
                  placeholder="Enter your username"
                  autoComplete="off"
                  {...getNoAutofillProps(loginInputsEditable, () => setLoginInputsEditable(true))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                />
                {errors.loginUser && (
                  <p className="mt-1 text-xs text-rose-600">{errors.loginUser.message}</p>
                )}
              </div>

              <PasswordField
                id="shiksha-signin-key"
                label="Password"
                placeholder="Enter your password"
                registration={register("loginSecret", { required: "Password is required" })}
                error={errors.loginSecret?.message}
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                autoComplete="new-password"
                editable={loginInputsEditable}
                onUnlock={() => setLoginInputsEditable(true)}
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
            <form key="register-form" onSubmit={handleRegSubmit(onRegisterSubmit)} autoComplete="off" className="mt-5 space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="shiksha-reg-name" className="block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    id="shiksha-reg-name"
                    {...regField("regFullName", { required: "Name is required" })}
                    placeholder="e.g. Chetan Shindhe"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.regFullName && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regFullName.message}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="shiksha-reg-handle" className="block text-xs font-semibold text-slate-700">
                    Username *
                  </label>
                  <input
                    id="shiksha-reg-handle"
                    {...regField("regHandle", {
                      required: "Username is required",
                      minLength: { value: 3, message: "Minimum 3 characters" },
                    })}
                    placeholder="e.g. chetan_shindhe"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.regHandle && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regHandle.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="shiksha-reg-org" className="block text-xs font-semibold text-slate-700">
                    Institute Name *
                  </label>
                  <input
                    id="shiksha-reg-org"
                    {...regField("regOrg", { required: "Institute name is required" })}
                    placeholder="e.g. Vidya Academy"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.regOrg && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regOrg.message}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="shiksha-reg-city" className="block text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    id="shiksha-reg-city"
                    {...regField("regCity")}
                    placeholder="e.g. Pune"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="shiksha-reg-email" className="block text-xs font-semibold text-slate-700">
                    Email (Optional)
                  </label>
                  <input
                    id="shiksha-reg-email"
                    type="email"
                    {...regField("regEmail")}
                    placeholder="you@institute.in"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label htmlFor="shiksha-reg-phone" className="block text-xs font-semibold text-slate-700">
                    Mobile (Optional)
                  </label>
                  <input
                    id="shiksha-reg-phone"
                    {...regField("regPhone", {
                      validate: (v) =>
                        !v?.trim() ||
                        /^[6-9]\d{9}$/.test(v.trim()) ||
                        "10-digit Indian mobile",
                    })}
                    placeholder="9820123456"
                    autoComplete="off"
                    {...getNoAutofillProps(regInputsEditable, () => setRegInputsEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-teal-500"
                  />
                  {regErrors.regPhone && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regPhone.message}</p>
                  )}
                </div>
              </div>

              <PasswordField
                id="shiksha-reg-secret"
                label="Password (min 6 chars) *"
                placeholder="Enter password (min 6 chars)"
                registration={regField("regSecret", {
                  required: "Password is required",
                  minLength: { value: 6, message: "Minimum 6 characters" },
                })}
                error={regErrors.regSecret?.message}
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                autoComplete="new-password"
                editable={regInputsEditable}
                onUnlock={() => setRegInputsEditable(true)}
              />

              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input type="checkbox" required className="mt-0.5" />
                <span>
                  Main{" "}
                  <Link href="/privacy" target="_blank" className="font-semibold text-teal-700 underline">
                    Privacy Policy
                  </Link>{" "}
                  se sehmat hoon
                </span>
              </label>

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
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-teal-600" />
          Powered by Next.js Node.js APIs &amp; MongoDB Atlas
        </p>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Link
            href="/principal-login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-semibold text-indigo-800 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-100"
          >
            <Building2 className="h-4 w-4 text-indigo-600" />
            Principal Portal Login
          </Link>
          <Link
            href={nextPath ? `/creator-login?next=${encodeURIComponent(nextPath)}` : "/creator-login"}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-xs font-semibold text-purple-800 shadow-sm transition-colors hover:border-purple-300 hover:bg-purple-100"
          >
            <ShieldCheck className="h-4 w-4 text-purple-600" />
            App Creator Login
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">
          <Link href="/privacy" className="font-semibold text-teal-700 hover:underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
