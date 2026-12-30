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
  GraduationCap,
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

interface PrincipalLoginValues {
  principalUser: string;
  principalSecret: string;
}

interface PrincipalRegisterValues {
  regFullName: string;
  regHandle: string;
  regCollege: string;
  regCity: string;
  regEmail?: string;
  regPhone?: string;
  regSecret: string;
}

const EMPTY_LOGIN: PrincipalLoginValues = {
  principalUser: "",
  principalSecret: "",
};

const EMPTY_REG: PrincipalRegisterValues = {
  regFullName: "",
  regHandle: "",
  regCollege: "",
  regCity: "",
  regEmail: "",
  regPhone: "",
  regSecret: "",
};

export default function PrincipalLoginPage() {
  const router = useRouter();
  const { login, registerAccount, showToast } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const [backendStatusError, setBackendStatusError] = useState<string | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [registeredMessage, setRegisteredMessage] = useState<string | null>(null);
  const [loginEditable, setLoginEditable] = useState(false);
  const [regEditable, setRegEditable] = useState(false);

  const {
    register,
    handleSubmit,
    reset: resetLogin,
    formState: { errors },
  } = useForm<PrincipalLoginValues>({ defaultValues: EMPTY_LOGIN });

  const {
    register: regField,
    handleSubmit: handleRegSubmit,
    reset: resetReg,
    formState: { errors: regErrors },
  } = useForm<PrincipalRegisterValues>({ defaultValues: EMPTY_REG });

  const clearForms = () => {
    setLoginEditable(false);
    setRegEditable(false);
    resetLogin(EMPTY_LOGIN);
    resetReg(EMPTY_REG);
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
    clearForms();
    checkBackendHealth();
  }, []);

  const onLoginSubmit = async (values: PrincipalLoginValues) => {
    setAuthError(null);
    setRegisteredMessage(null);
    setSubmitting(true);
    try {
      const authedUser = await login({
        username: values.principalUser,
        password: values.principalSecret,
        expectedRole: "principal",
      });
      showToast({
        title: `Welcome, ${authedUser.name}`,
        description: "Signed in to College Principal Portal.",
        variant: "success",
      });
      router.push("/principal");
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Principal sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const onRegisterSubmit = async (values: PrincipalRegisterValues) => {
    setAuthError(null);
    setRegisteredMessage(null);
    setSubmitting(true);
    try {
      const created = await registerAccount({
        name: values.regFullName,
        username: values.regHandle,
        instituteName: values.regCollege,
        city: values.regCity,
        email: values.regEmail,
        phone: values.regPhone,
        password: values.regSecret,
        role: "principal",
      });
      clearForms();
      setShowPassword(false);
      setMode("login");
      setRegisteredMessage(
        `Principal account created for ${created.name}! Sign in below with username "${created.username}". College Code: ${created.collegeCode || ""}`
      );
      showToast({
        title: "Principal account created!",
        description: "Please sign in to open your College Principal Portal.",
        variant: "success",
      });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Could not create principal account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-900 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-md">
        <div className="flex justify-center">
          <BrandLogo href="/" dark subtitle="College Principal Portal" />
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-7 shadow-elevated sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800">
              <Building2 className="h-3.5 w-3.5" />
              College Principal
            </span>
            <button
              type="button"
              onClick={() => {
                setAuthError(null);
                setRegisteredMessage(null);
                setShowPassword(false);
                clearForms();
                setMode((m) => (m === "login" ? "register" : "login"));
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-100"
            >
              {mode === "login" ? (
                <>
                  <UserPlus className="h-3.5 w-3.5 text-indigo-700" />
                  New Principal? Register College
                </>
              ) : (
                <>
                  <ArrowRight className="h-3.5 w-3.5 text-indigo-700" />
                  Back to Sign In
                </>
              )}
            </button>
          </div>

          <h1 className="mt-3 text-xl font-bold text-navy-900">
            {mode === "login" ? "Principal Portal Sign In" : "Register College Principal"}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {mode === "login"
              ? "Monitor all college teachers' internal marks and class-wise attendance."
              : "Create your College Principal workspace in MongoDB Atlas."}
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
            <form
              key="principal-login-form"
              onSubmit={handleSubmit(onLoginSubmit)}
              autoComplete="off"
              className="mt-5 space-y-4"
            >
              <div>
                <label
                  htmlFor="principal-signin-user"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Principal Username
                </label>
                <input
                  id="principal-signin-user"
                  {...register("principalUser", { required: "Principal username is required" })}
                  placeholder="Enter principal username"
                  autoComplete="off"
                  {...getNoAutofillProps(loginEditable, () => setLoginEditable(true))}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
                />
                {errors.principalUser && (
                  <p className="mt-1 text-xs text-rose-600">{errors.principalUser.message}</p>
                )}
              </div>

              <PasswordField
                id="principal-signin-key"
                label="Password"
                placeholder="Enter password"
                registration={register("principalSecret", { required: "Password is required" })}
                error={errors.principalSecret?.message}
                visible={showPassword}
                onToggle={() => setShowPassword((v) => !v)}
                autoComplete="new-password"
                editable={loginEditable}
                onUnlock={() => setLoginEditable(true)}
                focusRingClass="focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
              />

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Open Principal Portal
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          ) : (
            <form
              key="principal-register-form"
              onSubmit={handleRegSubmit(onRegisterSubmit)}
              autoComplete="off"
              className="mt-5 space-y-3.5"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="preg-name" className="block text-xs font-semibold text-slate-700">
                    Principal Name *
                  </label>
                  <input
                    id="preg-name"
                    {...regField("regFullName", { required: "Name is required" })}
                    placeholder="e.g. Dr. Principal"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                  {regErrors.regFullName && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regFullName.message}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="preg-handle" className="block text-xs font-semibold text-slate-700">
                    Username *
                  </label>
                  <input
                    id="preg-handle"
                    {...regField("regHandle", {
                      required: "Username is required",
                      minLength: { value: 3, message: "Minimum 3 characters" },
                    })}
                    placeholder="e.g. principal_kle"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                  {regErrors.regHandle && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regHandle.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="preg-college" className="block text-xs font-semibold text-slate-700">
                    College Name *
                  </label>
                  <input
                    id="preg-college"
                    {...regField("regCollege", { required: "College name is required" })}
                    placeholder="e.g. KLE BCA & BBA College"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                  {regErrors.regCollege && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regCollege.message}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="preg-city" className="block text-xs font-semibold text-slate-700">
                    City
                  </label>
                  <input
                    id="preg-city"
                    {...regField("regCity")}
                    placeholder="e.g. Mahalingpur"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="preg-email" className="block text-xs font-semibold text-slate-700">
                    Email (Optional)
                  </label>
                  <input
                    id="preg-email"
                    type="email"
                    {...regField("regEmail")}
                    placeholder="principal@college.edu"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label htmlFor="preg-phone" className="block text-xs font-semibold text-slate-700">
                    Mobile (Optional)
                  </label>
                  <input
                    id="preg-phone"
                    {...regField("regPhone", {
                      validate: (v) =>
                        !v?.trim() ||
                        /^[6-9]\d{9}$/.test(v.trim()) ||
                        "10-digit Indian mobile",
                    })}
                    placeholder="9820123456"
                    autoComplete="off"
                    {...getNoAutofillProps(regEditable, () => setRegEditable(true))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-600"
                  />
                  {regErrors.regPhone && (
                    <p className="mt-1 text-xs text-rose-600">{regErrors.regPhone.message}</p>
                  )}
                </div>
              </div>

              <PasswordField
                id="preg-secret"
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
                editable={regEditable}
                onUnlock={() => setRegEditable(true)}
                focusRingClass="focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/20"
              />

              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input type="checkbox" required className="mt-0.5" />
                <span>
                  Main{" "}
                  <Link href="/privacy" target="_blank" className="font-semibold text-indigo-700 underline">
                    Privacy Policy
                  </Link>{" "}
                  se sehmat hoon
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-70"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Create Principal Workspace
              </button>
            </form>
          )}
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-400">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          Teachers using the same College Name or College Code sync automatically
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
            href="/creator-login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-purple-400/30 bg-purple-500/15 px-4 py-2.5 text-xs font-semibold text-purple-200 transition-colors hover:border-purple-400/50 hover:bg-purple-500/25"
          >
            <ShieldCheck className="h-4 w-4 text-purple-300" />
            App Creator Login
          </Link>
        </div>
        <p className="mt-3 text-center text-xs text-slate-400">
          <Link href="/privacy" className="font-semibold text-teal-400 hover:underline">
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
