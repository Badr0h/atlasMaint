// Docker/nginx: VITE_API_URL="" (same-origin /api). Local Vite: .env -> http://localhost:8082
export const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8082';

export const UNAUTHORIZED_EVENT = 'atlasmaint:unauthorized';

export type AuthUser = {
  token: string;
  id?: number;
  email: string;
  fullName: string;
  roles: string[];
  theme: 'LIGHT' | 'DARK';
};

export type Profile = {
  id: number;
  email: string;
  fullName: string;
  roles: string[];
  createdAt: string;
  theme: 'LIGHT' | 'DARK';
};

export type UpdateProfilePayload = {
  fullName?: string;
  currentPassword?: string;
  newPassword?: string;
  theme?: 'LIGHT' | 'DARK';
};

export class ApiError extends Error {
  status: number;
  /** Code métier renvoyé en 409 (ex. REDUNDANCY_WARNING, REDUNDANCY_BLOCKED). */
  code?: string;
  details?: Record<string, unknown>;

  constructor(status: number, message: string, code?: string, details?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = `Erreur HTTP ${response.status}`;
    let code: string | undefined;
    let details: Record<string, unknown> | undefined;
    try {
      const body = await response.json();
      message = body.message ?? message;
      code = body.code;
      details = body.details;
    } catch {
      /* ignore */
    }
    if (response.status === 401 && token) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    if (response.status === 403 && message.startsWith('Erreur HTTP')) {
      message = 'Action non autorisée pour votre rôle';
    }
    throw new ApiError(response.status, message, code, details);
  }

  if (response.status === 204 || response.headers.get('Content-Length') === '0') {
    return undefined as T;
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export async function loginRequest(email: string, password: string): Promise<AuthUser> {
  const data = await apiFetch<{
    token: string;
    id: number;
    email: string;
    fullName: string;
    roles: string[];
    theme: 'LIGHT' | 'DARK';
  }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return {
    token: data.token,
    id: data.id,
    email: data.email,
    fullName: data.fullName,
    roles: data.roles,
    theme: data.theme === 'DARK' ? 'DARK' : 'LIGHT',
  };
}

export async function meRequest(token: string): Promise<Profile> {
  return apiFetch<Profile>('/api/auth/me', { method: 'GET' }, token);
}

export async function updateProfileRequest(token: string, payload: UpdateProfilePayload): Promise<Profile> {
  return apiFetch<Profile>(
    '/api/auth/me',
    { method: 'PATCH', body: JSON.stringify(payload) },
    token,
  );
}
