// Docker/nginx: VITE_API_URL="" (same-origin /api). Local Vite: .env -> http://localhost:8082
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8082';

export type AuthUser = {
  token: string;
  email: string;
  fullName: string;
  roles: string[];
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set('Content-Type', 'application/json');
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Erreur HTTP ${response.status}`;
    try {
      const body = await response.json();
      message = body.message ?? message;
    } catch {
      /* ignore */
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export async function loginRequest(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<{
    token: string;
    email: string;
    fullName: string;
    roles: string[];
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return {
    token: data.token,
    email: data.email,
    fullName: data.fullName,
    roles: data.roles,
  };
}

export async function meRequest(token: string) {
  return apiFetch<{ id: number; email: string; fullName: string; roles: string[] }>(
    '/api/auth/me',
    { method: 'GET' },
    token,
  );
}
