"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { PrincipalPortalData } from "@/types";

export function usePrincipalPortal(monthFilter = "all") {
  const [data, setData] = useState<PrincipalPortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (overrideMonth?: string) => {
    setLoading(true);
    setError(null);
    try {
      const m = overrideMonth ?? monthFilter;
      const qs = m && m !== "all" ? `?month=${encodeURIComponent(m)}` : "";
      const res = await apiFetch<PrincipalPortalData>(`/api/principal/overview${qs}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load Principal Portal.");
    } finally {
      setLoading(false);
    }
  }, [monthFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
