const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";

export function getApiUrl(url: string): string {
  return url.startsWith("http") ? url : `${API_BASE}${url}`;
}

export async function downloadPdfFromApi(
  url: string,
  fallbackFilename: string
): Promise<string> {
  const target = getApiUrl(url);
  const res = await fetch(target, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    let msg = `Could not download PDF (${res.status})`;
    const text = await res.text().catch(() => "");
    if (text) {
      try {
        const parsed = JSON.parse(text) as { error?: string };
        if (typeof parsed.error === "string" && parsed.error.trim()) {
          msg = parsed.error;
        }
      } catch {
        msg = text.slice(0, 140);
      }
    }
    throw new Error(msg);
  }

  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1]?.trim() || fallbackFilename;

  const blob = await res.blob();
  const pdfBlob = new Blob([blob], { type: "application/pdf" });
  const blobUrl = URL.createObjectURL(pdfBlob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  link.rel = "noopener noreferrer";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
  return filename;
}

export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const target = getApiUrl(url);

  let res: Response;
  try {
    res = await fetch(target, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers ?? {}),
      },
    });
  } catch {
    throw new Error(
      "Cannot reach the Node.js backend server on http://localhost:5000. Run 'cd backend', install dependencies, configure 'backend/.env', and run 'npm run dev'."
    );
  }

  const text = await res.text();
  let data: Record<string, unknown> = {};
  let isJson = false;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
      isJson = typeof data === "object" && data !== null;
    } catch {
      isJson = false;
    }
  }

  if (!res.ok) {
    if (isJson && typeof data.error === "string") {
      throw new Error(data.error);
    }
    if (res.status >= 500) {
      throw new Error(
        "Backend server (http://localhost:5000) is not running or MongoDB Atlas is not connected. Start it from the backend/ folder with 'npm run dev'."
      );
    }
    throw new Error(`Request failed (${res.status})`);
  }

  return data as T;
}
