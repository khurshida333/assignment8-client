import { authClient } from "@/lib/auth-client";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/+$/, "");

const TOKEN_KEY = "letshelp_jwt";

interface ApiResult {
  response: Response;
  data: unknown;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function exchangeSessionForJwt(
  email: string,
  name?: string
): Promise<string | null> {
  if (!email || typeof window === "undefined") return null;

  try {
    const response = await fetch(`${API_BASE_URL}/api/auth/jwt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim(), name }),
    });

    if (!response.ok) {
      return null;
    }

    const result = (await response.json()) as { token?: unknown };
    if (typeof result?.token === "string" && result.token) {
      localStorage.setItem(TOKEN_KEY, result.token);
      return result.token;
    }
  } catch {
    // Network or parsing errors should not break the caller's auth flow.
  }

  return null;
}

export function getStoredJwt(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function clearStoredJwt(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

async function refreshJwtFromSession(): Promise<string | null> {
  try {
    const { data } = await authClient.getSession();
    const user = data?.user;
    if (!user?.email) return null;
    return exchangeSessionForJwt(user.email, user.name);
  } catch {
    return null;
  }
}

function buildHeaders(
  headers: HeadersInit | undefined,
  token: string | null
): Headers {
  const requestHeaders = new Headers(headers);

  if (!requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  return requestHeaders;
}

async function sendRequest(
  path: string,
  options: RequestInit,
  token: string | null
): Promise<ApiResult> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: buildHeaders(options.headers, token),
  });

  const data = await response.json().catch(() => null);

  return { response, data };
}

function getErrorMessage(data: unknown): string | undefined {
  if (data && typeof data === "object" && "message" in data) {
    const message = (data as { message?: unknown }).message;
    return typeof message === "string" ? message : undefined;
  }
  return undefined;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { requiresAuth?: boolean } = {}
): Promise<T> {
  const { requiresAuth = false, headers, ...rest } = options;
  let token = requiresAuth ? getStoredJwt() : null;

  let result = await sendRequest(path, { ...rest, headers }, token);

  // A 401 from the API means the stored JWT is missing, invalid, or expired.
  // Clear it and attempt exactly one clean re-exchange from the current Better
  // Auth session before surfacing the failure. The single retry prevents loops.
  if (requiresAuth && result.response.status === 401) {
    clearStoredJwt();
    token = await refreshJwtFromSession();

    if (token) {
      result = await sendRequest(path, { ...rest, headers }, token);
    }
  }

  if (!result.response.ok) {
    throw new ApiError(
      getErrorMessage(result.data) || "API request failed",
      result.response.status
    );
  }

  return result.data as T;
}
