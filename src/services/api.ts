const API_BASE = "/api";

// Keep backend session JWT strictly in JS memory rather than localStorage.
// Persistent sessions are managed securely by Firebase Authentication.
let sessionToken: string | null = null;

export function getToken(): string | null {
  return sessionToken;
}

export function setToken(token: string) {
  sessionToken = token;
}

export function removeToken() {
  sessionToken = null;
  try {
    localStorage.removeItem("studokart_token");
  } catch {
    // Ignore storage access errors
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: string;
    body?: any;
    isFormData?: boolean;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = getToken();

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.body && !options.isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method || "GET",
    headers,
    body: options.isFormData
      ? options.body
      : options.body
      ? JSON.stringify(options.body)
      : undefined,
  });

  const text = await response.text();
  let data: any = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch (e) {
      data = { raw: text };
    }
  }

  if (!response.ok) {
    const errorMsg = data?.error || `Request failed with status ${response.status}`;
    throw new Error(errorMsg);
  }

  return data as T;
}

export const DEFAULT_PRODUCT_FALLBACK =
  "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=1200&q=80";

export function resolveImageUrl(url?: string | null): string {
  if (!url || typeof url !== "string") {
    return DEFAULT_PRODUCT_FALLBACK;
  }
  const clean = url.trim();
  if (!clean || clean === "null" || clean === "undefined") {
    return DEFAULT_PRODUCT_FALLBACK;
  }
  if (clean.startsWith("http://") || clean.startsWith("https://") || clean.startsWith("data:") || clean.startsWith("blob:")) {
    return clean;
  }
  const base = import.meta.env.BASE_URL || "/";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  if (clean.startsWith("public/uploads/")) {
    return `${normalizedBase}${clean.replace(/^public\//, "")}`;
  }
  if (clean.startsWith("/public/uploads/")) {
    return `${normalizedBase}${clean.replace(/^\/public\//, "")}`;
  }
  if (clean.startsWith("uploads/")) {
    return `${normalizedBase}${clean}`;
  }
  if (clean.startsWith("/")) {
    return `${normalizedBase}${clean.slice(1)}`;
  }
  return `${normalizedBase}${clean}`;
}
