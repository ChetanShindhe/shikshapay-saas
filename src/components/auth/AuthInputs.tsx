"use client";

import React from "react";
import { UseFormRegisterReturn } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";

export function getNoAutofillProps(editable: boolean, onUnlock?: () => void) {
  return {
    readOnly: !editable,
    onFocus: (e: React.FocusEvent<HTMLInputElement>) => {
      e.currentTarget.readOnly = false;
      onUnlock?.();
    },
    onPointerDown: (e: React.PointerEvent<HTMLInputElement>) => {
      e.currentTarget.readOnly = false;
      onUnlock?.();
    },
  };
}

export function PasswordField({
  id,
  label,
  registration,
  error,
  visible,
  onToggle,
  placeholder,
  autoComplete = "new-password",
  editable = true,
  onUnlock,
  focusRingClass = "focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20",
}: {
  id: string;
  label: string;
  registration: UseFormRegisterReturn;
  error?: string;
  visible: boolean;
  onToggle: () => void;
  placeholder?: string;
  autoComplete?: string;
  editable?: boolean;
  onUnlock?: () => void;
  focusRingClass?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          autoComplete={autoComplete}
          {...getNoAutofillProps(editable, onUnlock)}
          {...registration}
          className={`w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-10 text-sm outline-none ${focusRingClass}`}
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
