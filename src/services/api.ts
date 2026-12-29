import { handleDemoApiRequest, getActiveDemoUser } from "./demoStore";
import {
  handleGrovaStaticRequest,
  isStaticStoreEligiblePath,
} from "./grovaStaticStore";

const API_BASE = "/api";

// Keep backend session JWT strictly in JS memory rather than localStorage.
// Persistent sessions are managed securely by Firebase Authentication.
let sessionToken: string | null = null;
// Once we detect that this origin is serving static HTML instead of Express API,
// avoid spamming repeated 404 fetches on subsequent storefront requests.
let staticHostDetected = false;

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

function shouldFallbackToDemoStore(path: string): boolean {
  // Never spoof auth login/register/firebase verification, admin, or GrovaMart store endpoints in the campus demo store
  const cleanPath = path.split("?")[0];
  if (
    cleanPath === "/auth/login" ||
    cleanPath === "/auth/register" ||
    cleanPath === "/auth/firebase" ||
    cleanPath === "/auth/switch-demo" ||
    cleanPath === "/auth/me" ||
    cleanPath.startsWith("/admin") ||
    cleanPath.startsWith("/store")
  ) {
    return false;
  }
  return true;
}

export async function apiRequest<T = any>(
  path: string,
  options: {
    method?: string;
    body?: any;
    isFormData?: boolean;
  } = {}
): Promise<T> {
  // Fast-path when static hosting (e.g., GitHub Pages) has already been detected
  if (staticHostDetected) {
    if (isStaticStoreEligiblePath(path)) {
      return handleGrovaStaticRequest<T>(path, options);
    }
    if (shouldFallbackToDemoStore(path)) {
      return handleDemoApiRequest<T>(path, options);
    }
  }

  // When user is signed into a static-host demo/Firebase fallback session (no backend JWT),
  // route marketplace actions directly to the local browser store so there are zero network errors.
  if (!sessionToken && getActiveDemoUser()) {
    if (isStaticStoreEligiblePath(path)) {
      return handleGrovaStaticRequest<T>(path, options);
    }
    if (shouldFallbackToDemoStore(path)) {
      return handleDemoApiRequest<T>(path, options);
    }
  }

  const headers: Record<string, string> = {};
  const token = getToken();

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options.body && !options.isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.isFormData
        ? options.body
        : options.body
        ? JSON.stringify(options.body)
        : undefined,
    });
  } catch (networkErr) {
    if (isStaticStoreEligiblePath(path)) {
      staticHostDetected = true;
      return handleGrovaStaticRequest<T>(path, options);
    }
    if (shouldFallbackToDemoStore(path)) {
      return handleDemoApiRequest<T>(path, options);
    }
    throw networkErr;
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const text = await response.text();

  // Detect static host SPA rewrite / 404 HTML page (GitHub Pages / Vercel returning index.html or 404.html for /api/*)
  const looksLikeHtml =
    contentType.includes("text/html") ||
    text.trimStart().toLowerCase().startsWith("<!doctype html") ||
    text.trimStart().toLowerCase().startsWith("<html");

  if (looksLikeHtml) {
    if (isStaticStoreEligiblePath(path)) {
      staticHostDetected = true;
      return handleGrovaStaticRequest<T>(path, options);
    }
    if (shouldFallbackToDemoStore(path)) {
      staticHostDetected = true;
      return handleDemoApiRequest<T>(path, options);
    }
  }

  let data: any = null;
  if (text && !looksLikeHtml) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }

  // Non-JSON 404/405/501/502/503 indicates no backend server is deployed on this host
  if (
    !response.ok &&
    !data?.error &&
    [404, 405, 501, 502, 503].includes(response.status)
  ) {
    if (isStaticStoreEligiblePath(path)) {
      staticHostDetected = true;
      return handleGrovaStaticRequest<T>(path, options);
    }
    if (shouldFallbackToDemoStore(path)) {
      staticHostDetected = true;
      return handleDemoApiRequest<T>(path, options);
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
