const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ?? "";

export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const target = url.startsWith("http") ? url : `${API_BASE}${url}`;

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
