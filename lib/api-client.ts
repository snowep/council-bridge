// Centralized API client for all frontend HTTP requests
// Single source of truth for auth headers, error handling, response parsing

export interface ApiError extends Error {
  status?: number;
  statusText?: string;
  data?: unknown;
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('session_token');
}

function handleUnauthorized(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('session_token');
    window.location.href = '/login';
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');

  if (!response.ok) {
    const errorData = isJson ? await response.json().catch(() => ({})) : {};
    const error: ApiError = new Error(
      (errorData as any).message || `HTTP ${response.status}: ${response.statusText}`
    );
    error.status = response.status;
    error.statusText = response.statusText;
    error.data = errorData;
    throw error;
  }

  if (!isJson) {
    return undefined as T;
  }

  return response.json();
}

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  return parseResponse<T>(response);
}

// Typed HTTP methods
export const apiGet = <T>(url: string) => apiRequest<T>(url, { method: 'GET' });

export const apiPost = <T>(url: string, data?: unknown) =>
  apiRequest<T>(url, { method: 'POST', body: JSON.stringify(data) });

export const apiPut = <T>(url: string, data?: unknown) =>
  apiRequest<T>(url, { method: 'PUT', body: JSON.stringify(data) });

export const apiPatch = <T>(url: string, data?: unknown) =>
  apiRequest<T>(url, { method: 'PATCH', body: JSON.stringify(data) });

export const apiDelete = <T>(url: string) =>
  apiRequest<T>(url, { method: 'DELETE' });

// Error message extraction (preserves backend response structure)
export function getErrorMessage(err: unknown, fallback = 'An error occurred'): string {
  if (err instanceof Error) {
    const apiErr = err as ApiError;
    if (apiErr.data && typeof apiErr.data === 'object' && 'message' in apiErr.data) {
      return String((apiErr.data as any).message);
    }
    return apiErr.message || fallback;
  }
  return fallback;
}

// Check if error is unauthorized (401)
export function isUnauthorized(err: unknown): boolean {
  if (err instanceof Error) {
    const apiErr = err as ApiError;
    return apiErr.status === 401;
  }
  return false;
}