const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TOKEN_KEY = "letshelp_jwt";

export async function exchangeSessionForJwt(
  email: string,
  name?: string
): Promise<string | null> {
  if (!email) return null;

  const response = await fetch(`${API_BASE_URL}/api/auth/jwt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim(), name }),
  });

  if (!response.ok) {
    return null;
  }

  const result = await response.json();
  if (result?.token) {
    localStorage.setItem(TOKEN_KEY, result.token);
    return result.token as string;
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

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { requiresAuth?: boolean } = {}
): Promise<T> {
  const { requiresAuth = false, headers, ...rest } = options;

  const requestHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...(headers as Record<string, string>),
  };

  if (requiresAuth) {
    const token = getStoredJwt();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers: requestHeaders,
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.message || "API request failed");
  }

  return data as T;
}