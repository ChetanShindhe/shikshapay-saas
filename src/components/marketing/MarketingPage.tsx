"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import {
  ArrowRight,
  BarChart3,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  FileCheck2,
  History,
  IndianRupee,
  Layers,
  Menu,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Modal } from "@/components/ui/Modal";
import { WhatsAppPhonePreview } from "@/components/ui/WhatsAppPhonePreview";
import { useApp } from "@/context/AppContext";
import { formatINR } from "@/lib/format";

interface ContactFormValues {
  name: string;
  phone: string;
  institute: string;
  message: string;
}

const FEATURES = [
  {
    icon: UserCheck,
    title: "One-Click Attendance",
    description:
      "All students default to Present. Tap only the absent students on your phone and submit your batch in under 15 seconds.",
  },
  {
    icon: MessageSquare,
    title: "Instant WhatsApp Absence Alerts",
    description:
      "Parents automatically receive an official WhatsApp alert the moment their child is marked absent for class.",
  },
  {
    icon: IndianRupee,
    title: "UPI AutoPay Fee Collection",
    description:
      "Set up recurring monthly UPI mandates once. Fees are auto-debited on the chosen billing date without awkward reminders.",
  },
  {
    icon: Users,
    title: "Student Management",
    description:
      "Maintain clean student profiles, parent WhatsApp numbers, assigned batches, fee amounts, and billing dates in one place.",
  },
  {
    icon: Layers,
    title: "Batch Management",
    description:
      "Organize Class 8–12, JEE, NEET, or home tuition batches with timings, teachers, and default monthly tuition fees.",
  },
  {
    icon: BarChart3,
    title: "Monthly Revenue Reports",
    description:
      "Track collected vs. pending tuition fees, batch performance, and monthly cash flow with exportable CSV reports.",
  },
  {
    icon: FileCheck2,
    title: "Automatic Payment Receipts",
    description:
      "Generate branded digital fee receipts automatically after every successful payment for parents to download anytime.",
  },
  {
    icon: History,
    title: "Parent Attendance History",
    description:
      "Give parents a zero-login portal link to view daily attendance history, payment status, receipts, and AutoPay setup.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Add students and create batches",
    description:
      "Set up your tuition batches with timings and monthly fees, then add students with their parent's WhatsApp number.",
  },
  {
    step: "02",
    title: "Mark attendance and notify parents",
    description:
      "Open the mobile-friendly attendance screen, tap absent students, and instantly trigger WhatsApp alerts to parents.",
  },
  {
    step: "03",
    title: "Collect monthly fees through UPI AutoPay",
    description:
      "Share a simple Parent Portal link. Parents approve UPI AutoPay once and monthly fees arrive automatically.",
  },
];

const BENEFITS = [
  {
    title: "Save 6+ hours every week",
    description: "Replace paper registers, Excel fee trackers, and manual broadcast lists with one calm workflow.",
  },
  {
    title: "Zero awkward fee follow-ups",
    description: "Automated UPI AutoPay and polite WhatsApp reminders collect fees on time without personal friction.",
  },
  {
    title: "Higher parent trust & retention",
    description: "Instant absence alerts and transparent attendance history make your coaching institute look organized and reliable.",
  },
  {
    title: "Built for mobile first",
    description: "Mark attendance between classes right from your Android phone or iPhone with large, thumb-friendly toggles.",
  },
];

const FAQS = [
  {
    q: "Do parents need to download an app or create a password?",
    a: "No. Parents receive a secure portal link on WhatsApp. They can view attendance history, download receipts, and approve UPI AutoPay directly from their mobile browser.",
  },
  {
    q: "How does UPI AutoPay work for monthly tuition fees?",
    a: "Parents approve a recurring e-mandate via PhonePe, Google Pay, Paytm, or BHIM once. Every month on the chosen billing date (1st–28th), the fee is collected automatically.",
  },
  {
    q: "What happens if a student is absent for class?",
    a: "As soon as you tap Submit Attendance, ShikshaPay automatically sends a WhatsApp absence alert to the parent with batch name, date, and timing.",
  },
  {
    q: "Can individual home tutors also use this platform?",
    a: "Yes. Whether you teach 12 students at home or manage 200+ students across multiple batches in a coaching centre, the Starter Trial and Basic plans fit right in.",
  },
];

export function MarketingPage() {
  const { plans, user, showToast } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewTab, setPreviewTab] = useState<"attendance" | "autopay" | "whatsapp">("attendance");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [legalModal, setLegalModal] = useState<"privacy" | "terms" | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>();

  const onContactSubmit = (data: ContactFormValues) => {
    showToast({
      title: "Message received!",
      description: `Thank you ${data.name}. Our onboarding team will reach out on +91 ${data.phone}.`,
      variant: "success",
    });
    reset();
  };

  return (
    <div className="min-h-screen bg-white text-navy-900">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <BrandLogo href="/" subtitle="Tuition & AutoPay SaaS" />

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#home" className="transition-colors hover:text-teal-700">
              Home
            </a>
            <a href="#features" className="transition-colors hover:text-teal-700">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-teal-700">
              How It Works
            </a>
            <a href="#pricing" className="transition-colors hover:text-teal-700">
              Pricing
            </a>
            <a href="#contact" className="transition-colors hover:text-teal-700">
              Contact
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <Link
              href="/login"
              className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
            >
              Login
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
            >
              Start Free Trial
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="rounded-xl border border-slate-200 p-2 text-slate-700 md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-3 text-sm font-medium text-slate-700">
              <a href="#home" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Home
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                How It Works
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Pricing
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Contact
              </a>
              <div className="mt-2 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-200 px-3 py-2.5 text-center font-semibold text-slate-700"
                >
                  Login
                </Link>
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-teal-600 px-3 py-2.5 text-center font-semibold text-white"
                >
                  Start Free Trial
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="home" className="relative overflow-hidden border-b border-slate-100 bg-slate-50/60 py-14 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-700">
              <Sparkles className="h-3.5 w-3.5" />
              Built for Indian Tutors & Coaching Institutes
            </div>
            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl lg:text-[44px] lg:leading-[1.15]">
              Smart Tuition Management. Automated Attendance. Hassle-Free Fee Collection.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Manage students, track daily attendance, notify parents on WhatsApp and collect monthly tuition fees automatically through UPI AutoPay.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3.5 text-sm font-semibold text-white shadow-card transition-all hover:bg-teal-700"
              >
                Start Free Trial
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-navy-900 shadow-soft transition-colors hover:bg-slate-50"
              >
                Explore Features
              </a>
            </div>

            {/* Direct Demo Entry Strip */}
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200/80 pt-6 text-xs font-medium text-slate-500">
              <span className="text-slate-700 font-semibold">Interactive Demos:</span>
              <Link href="/dashboard" className="text-teal-700 hover:underline">
                Teacher Dashboard →
              </Link>
              <Link href="/parent/demo-aarav-sharma" className="text-teal-700 hover:underline">
                Parent Portal (No Login) →
              </Link>
              {user?.role === "admin" && (
                <Link href="/admin" className="text-teal-700 hover:underline">
                  Super Admin Panel →
                </Link>
              )}
            </div>
          </div>

          {/* Right Side SaaS Dashboard Mockup */}
          <div className="lg:col-span-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-elevated sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-3 w-3 rounded-full bg-rose-400" />
                  <div className="h-3 w-3 rounded-full bg-amber-400" />
                  <div className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-semibold text-slate-500">
                    BrightMinds Tuition Academy • Live Overview
                  </span>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  AutoPay Active
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <p className="text-[11px] font-medium text-slate-500">Monthly Collected</p>
                  <p className="mt-1 text-lg font-bold text-navy-900 tabular-nums">₹1,42,500</p>
                  <p className="mt-0.5 text-[11px] font-medium text-emerald-600">+18% vs last mo</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <p className="text-[11px] font-medium text-slate-500">Today Present</p>
                  <p className="mt-1 text-lg font-bold text-navy-900 tabular-nums">68 / 72</p>
                  <p className="mt-0.5 text-[11px] font-medium text-teal-600">94.4% rate</p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <p className="text-[11px] font-medium text-slate-500">WhatsApp Alerts</p>
                  <p className="mt-1 text-lg font-bold text-navy-900 tabular-nums">4 Sent</p>
                  <p className="mt-0.5 text-[11px] font-medium text-sky-600">100% delivered</p>
                </div>
              </div>

              {/* Simulated Batch Attendance Card */}
              <div className="mt-4 rounded-xl border border-slate-200/80 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-navy-900">Class 10 CBSE Maths • 4:00 PM</p>
                    <p className="text-[11px] text-slate-500">Tap absent students to trigger WhatsApp alert</p>
                  </div>
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                    3 Present • 1 Absent
                  </span>
                </div>
                <div className="mt-3 space-y-2">
                  {[
                    { name: "Aarav Sharma", status: "Present", upi: "AutoPay Paid" },
                    { name: "Ananya Patel", status: "Present", upi: "AutoPay Paid" },
                    { name: "Rohan Deshmukh", status: "Absent", upi: "WhatsApp Alert Sent" },
                  ].map((row) => (
                    <div
                      key={row.name}
                      className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-800">
                          {row.name.split(" ").map((n) => n[0]).join("")}
                        </span>
                        <div>
                          <p className="font-semibold text-navy-900">{row.name}</p>
                          <p className="text-[11px] text-slate-500">{row.upi}</p>
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          row.status === "Present"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Platform Features</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Everything a modern tuition teacher needs
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Designed for speed and clarity — from daily attendance in class to automated UPI fee settlements.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft transition-all hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-card"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-600 transition-colors group-hover:bg-teal-600 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-navy-900">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-slate-100 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">How It Works</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Go live in 3 simple steps
            </h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((item) => (
              <div
                key={item.step}
                className="relative rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-navy-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Dashboard Preview + Benefits */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600">
                Interactive Product Preview
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Built to eliminate manual registers and fee chasing
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Switch between core workflows below to preview how ShikshaPay keeps parents informed and fees predictable.
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {BENEFITS.map((b) => (
                  <div key={b.title} className="rounded-xl border border-slate-200/70 bg-slate-50/50 p-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                      <h3 className="text-sm font-semibold text-navy-900">{b.title}</h3>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{b.description}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-4">
                  {[
                    { id: "attendance", label: "One-Click Attendance", icon: CalendarCheck2 },
                    { id: "autopay", label: "UPI AutoPay", icon: CreditCard },
                    { id: "whatsapp", label: "WhatsApp Alert", icon: MessageSquare },
                  ].map((tab) => {
                    const TabIcon = tab.icon;
                    const active = previewTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id as typeof previewTab)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-teal-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5">
                  {previewTab === "attendance" && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Class 12 Physics JEE • 5:45 PM</span>
                        <span className="font-semibold text-emerald-700">Marked in 11 sec</span>
                      </div>
                      {[
                        { n: "Kabir Malhotra", p: true },
                        { n: "Meera Nair", p: false },
                        { n: "Vivaan Joshi", p: true },
                      ].map((s) => (
                        <div
                          key={s.n}
                          className="flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3"
                        >
                          <span className="text-sm font-semibold text-navy-900">{s.n}</span>
                          <span
                            className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                              s.p
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-rose-50 text-rose-700"
                            }`}
                          >
                            {s.p ? "Present" : "Absent • Alert Queued"}
                          </span>
                        </div>
                      ))}
                      <Link
                        href="/dashboard/attendance"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Try live Attendance Screen <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}

                  {previewTab === "autopay" && (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-teal-50/70 p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-xs font-medium text-teal-800">Mandate ID: MNDT-2026-8841</p>
                            <p className="mt-0.5 text-base font-bold text-navy-900">
                              Aarav Sharma • ₹2,500 / month
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            Active
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-slate-600">
                          Auto-debit scheduled for 5th of every month via vikram.sharma@okicici
                        </p>
                      </div>
                      <Link
                        href="/parent/demo-aarav-sharma"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
                      >
                        Open Parent AutoPay Demo <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}

                  {previewTab === "whatsapp" && (
                    <WhatsAppPhonePreview
                      instituteName="BrightMinds Tuition Academy"
                      recipientLabel="Sanjay Deshmukh"
                      message={
                        "Namaste Sanjay ji,\nRohan Deshmukh was marked ABSENT for Class 10 CBSE Maths today (4:00 PM – 5:30 PM).\n\nView full attendance & fee receipts anytime on your Parent Portal."
                      }
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="border-y border-slate-100 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Simple Pricing</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Affordable plans for every tuition size
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Start free for 14 days. Upgrade anytime as your student batches grow.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-2xl border bg-white p-7 transition-shadow ${
                  plan.highlighted
                    ? "border-teal-500 shadow-elevated ring-1 ring-teal-500/20"
                    : "border-slate-200 shadow-soft"
                }`}
              >
                {plan.highlighted && (
                  <span className="absolute -top-3 right-6 rounded-full bg-teal-600 px-3 py-0.5 text-xs font-semibold text-white">
                    Most Popular
                  </span>
                )}
                <h3 className="text-lg font-bold text-navy-900">{plan.name}</h3>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="text-3xl font-extrabold text-navy-900 tabular-nums">
                    {formatINR(plan.price)}
                  </span>
                  <span className="text-sm text-slate-500">/ {plan.periodLabel}</span>
                </div>

                <ul className="mt-6 flex-1 space-y-3 text-sm text-slate-600">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/dashboard"
                  className={`mt-8 block w-full rounded-xl px-4 py-3 text-center text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-teal-600 text-white hover:bg-teal-700"
                      : "border border-slate-200 bg-slate-50 text-navy-900 hover:bg-slate-100"
                  }`}
                >
                  {plan.price === 0 ? "Start 14-Day Free Trial" : `Choose ${plan.name}`}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-600">FAQ</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-soft"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-navy-900 sm:text-base">{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180 text-teal-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="border-t border-slate-100 bg-slate-50/70 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Contact Us</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
                Questions about onboarding your coaching centre?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                Talk to our product specialists for bulk student imports, custom institute branding, or UPI AutoPay setup walkthroughs.
              </p>
              <div className="mt-6 space-y-3 text-sm text-slate-600">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-teal-600" />
                  <span>support@shikshapay.in</span>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-teal-600" />
                  <span>Mon – Sat, 9:30 AM to 7:00 PM IST</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit(onContactSubmit)}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">Your Name *</label>
                    <input
                      {...register("name", { required: "Please enter your name" })}
                      placeholder="e.g. Prof. Rajesh Kulkarni"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                    />
                    {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      WhatsApp Mobile Number *
                    </label>
                    <input
                      {...register("phone", {
                        required: "Please enter mobile number",
                        pattern: { value: /^[6-9]\d{9}$/, message: "Enter valid 10-digit Indian number" },
                      })}
                      placeholder="9820145678"
                      className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                    />
                    {errors.phone && <p className="mt-1 text-xs text-rose-600">{errors.phone.message}</p>}
                  </div>
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-700">
                    Coaching / Tuition Name
                  </label>
                  <input
                    {...register("institute")}
                    placeholder="e.g. BrightMinds Tuition Academy"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                </div>

                <div className="mt-4">
                  <label className="block text-xs font-semibold text-slate-700">Message *</label>
                  <textarea
                    rows={3}
                    {...register("message", { required: "Please write a short message" })}
                    placeholder="Tell us how many students and batches you manage..."
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                  {errors.message && <p className="mt-1 text-xs text-rose-600">{errors.message.message}</p>}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-700"
                >
                  Request Callback
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-navy-900 py-12 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-1">
            <BrandLogo href="/" dark subtitle="Tuition & AutoPay SaaS" />
            <p className="mt-4 text-xs leading-relaxed text-slate-400">
              Smart attendance tracking, automated WhatsApp parent alerts, and UPI AutoPay fee collection for Indian tutors and coaching centres.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Product</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#features" className="hover:text-teal-400">Features</a></li>
              <li><a href="#how-it-works" className="hover:text-teal-400">How It Works</a></li>
              <li><a href="#pricing" className="hover:text-teal-400">Pricing</a></li>
              <li><a href="#contact" className="hover:text-teal-400">Contact</a></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Live Interfaces</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/dashboard" className="hover:text-teal-400">Teacher Dashboard</Link></li>
              <li><Link href="/parent/demo-aarav-sharma" className="hover:text-teal-400">Parent Action Portal</Link></li>
              {user?.role === "admin" && (
                <li><Link href="/admin" className="hover:text-teal-400">Super Admin Panel</Link></li>
              )}
              <li><Link href="/login" className="hover:text-teal-400">Teacher Login</Link></li>
              <li><Link href="/creator-login" className="hover:text-teal-400">App Creator Login</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">Legal</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <button type="button" onClick={() => setLegalModal("privacy")} className="hover:text-teal-400">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegalModal("terms")} className="hover:text-teal-400">
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-slate-800 px-4 pt-6 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          © 2026 ShikshaPay Technologies (Frontend Prototype). All rights reserved.
        </div>
      </footer>

      <Modal
        open={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={legalModal === "privacy" ? "Privacy Policy (Demo)" : "Terms of Service (Demo)"}
      >
        <div className="space-y-3 text-sm leading-relaxed text-slate-600">
          <p>
            This is a frontend demonstration prototype for ShikshaPay. All student records, parent phone numbers,
            WhatsApp previews, and UPI AutoPay flows run strictly in local browser memory and{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">localStorage</code>.
          </p>
          <p>
            No actual financial transactions, NPCI/UPI mandates, or live WhatsApp Business messages are transmitted.
          </p>
        </div>
      </Modal>
    </div>
  );
}
