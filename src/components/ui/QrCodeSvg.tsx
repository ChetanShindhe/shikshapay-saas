"use client";

import React, { useMemo } from "react";
import { generateQrMatrix } from "@/lib/qrcode";

interface QrCodeSvgProps {
  value: string;
  size?: number;
  label?: string;
}

export function QrCodeSvg({
  value,
  size = 188,
  label = "UPI QR code",
}: QrCodeSvgProps) {
  const qr = useMemo(() => {
    const matrix = generateQrMatrix(value);
    if (!matrix) return null;

    const quiet = 4;
    const total = matrix.length + quiet * 2;
    const segments: string[] = [];

    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (matrix[r][c]) {
          segments.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
        }
      }
    }

    return { total, path: segments.join("") };
  }, [value]);

  if (!qr) {
    return (
      <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-[11px] text-slate-500">
        UPI string is too long to encode into QR. Use the UPI ID or app button instead.
      </div>
    );
  }

  return (
    <svg
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`0 0 ${qr.total} ${qr.total}`}
      shapeRendering="crispEdges"
      className="rounded-xl border border-slate-200 bg-white shadow-soft"
    >
      <rect width={qr.total} height={qr.total} fill="#FFFFFF" />
      <path d={qr.path} fill="#0F172A" />
    </svg>
  );
}
