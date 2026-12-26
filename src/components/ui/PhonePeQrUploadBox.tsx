"use client";

import React, { useState } from "react";
import { CheckCircle2, QrCode, Trash2, Upload } from "lucide-react";

interface PhonePeQrUploadBoxProps {
  qrUrl: string;
  title: string;
  description: string;
  accountLabel?: string;
  upiLabel?: string;
  uploading?: boolean;
  badgeText?: string;
  onFileSelected: (file: File) => void | Promise<void>;
  onRemove?: () => void | Promise<void>;
}

/** Shared click-to-select, drag-and-drop, and paste PhonePe QR code uploader. */
export function PhonePeQrUploadBox({
  qrUrl,
  title,
  description,
  accountLabel,
  upiLabel,
  uploading = false,
  badgeText = "Active",
  onFileSelected,
  onRemove,
}: PhonePeQrUploadBoxProps) {
  const [dragging, setDragging] = useState(false);

  const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) await onFileSelected(file);
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) await onFileSelected(file);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLDivElement>) => {
    const imageItem = Array.from(e.clipboardData.items).find((item) =>
      item.type.startsWith("image/")
    );
    const file = imageItem?.getAsFile();
    if (!file) return;
    e.preventDefault();
    await onFileSelected(file);
  };

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
      }}
      onDrop={handleDrop}
      onPaste={handlePaste}
      tabIndex={0}
      className={`rounded-2xl border-2 border-dashed p-5 transition-colors outline-none focus:ring-2 focus:ring-purple-500/30 ${
        dragging ? "border-purple-600 bg-purple-50" : "border-purple-200 bg-purple-50/30"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <QrCode className="h-4 w-4 text-purple-700" />
            <p className="text-sm font-bold text-navy-900">{title}</p>
          </div>
          <p className="mt-1 text-xs text-slate-600">{description}</p>
        </div>
        {qrUrl && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {badgeText}
          </span>
        )}
      </div>

      {qrUrl ? (
        <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-purple-200/80 bg-white p-4 sm:flex-row sm:justify-between">
          <div className="flex flex-col items-center gap-3 sm:flex-row">
            <div className="rounded-xl border border-slate-200 bg-white p-2 shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt="Uploaded PhonePe QR preview"
                className="h-36 w-36 rounded-lg object-contain"
              />
            </div>
            <div className="text-center sm:text-left">
              {accountLabel && (
                <p className="text-sm font-bold text-navy-900">{accountLabel}</p>
              )}
              {upiLabel && (
                <p className="mt-0.5 font-mono text-xs text-slate-600">{upiLabel}</p>
              )}
              <p className="mt-2 text-xs text-slate-500">
                Drop another image anywhere in this box or click Replace to update.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2 text-xs font-semibold text-purple-800 hover:bg-purple-100">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Select / Replace QR"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleInputChange}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            {onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove
              </button>
            )}
          </div>
        </div>
      ) : (
        <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-purple-200/80 bg-white px-5 py-7 text-center transition-colors hover:border-purple-400 hover:bg-purple-50/40">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
            <Upload className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold text-navy-900">
            {uploading
              ? "Processing & saving PhonePe QR..."
              : dragging
                ? "Drop your PhonePe QR image here"
                : "Drop your PhonePe QR image here, or click to select"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Supports PNG, JPG, WEBP • Paste (Ctrl+V) also supported
          </p>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleInputChange}
            disabled={uploading}
            className="sr-only"
          />
        </label>
      )}
    </div>
  );
}
