import Link from "next/link";
import { GraduationCap } from "lucide-react";

interface BrandLogoProps {
  href?: string;
  dark?: boolean;
  subtitle?: string;
  compact?: boolean;
}

export function BrandLogo({ href = "/", dark = false, subtitle, compact = false }: BrandLogoProps) {
  const content = (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
        <GraduationCap className="h-5 w-5" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className={`text-base font-bold tracking-tight ${dark ? "text-white" : "text-navy-900"}`}>
            Shiksha<span className="text-teal-600">Pay</span>
          </span>
          {subtitle && (
            <span className={`mt-0.5 text-[11px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus:outline-none">
      {content}
    </Link>
  );
}
