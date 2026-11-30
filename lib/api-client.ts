// API Client helper for Next.js pages
// Provides consistent error handling and request methods

export async function apiRequest<T>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const token = typeof window !== 'undefined'
    ? localStorage.getItem('session_token')
    : null;

  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  return response.json();
}

export function getErrorMessage(err: any, fallback: string = 'An error occurred'): string {
  const errorData = err?.response?.data?.error || err?.message;
  if (typeof errorData === 'string') return errorData;
  if (errorData?.message) return errorData.message;
  return err?.message || fallback;
}

// HTTP methods
export const apiGet = <T>(url: string) => apiRequest<T>(url, { method: 'GET' });
export const apiPost = <T>(url: string, data?: any) => apiRequest<T>(url, { method: 'POST', body: JSON.stringify(data) });
export const apiPut = <T>(url: string, data?: any) => apiRequest<T>(url, { method: 'PUT', body: JSON.stringify(data) });
export const apiPatch = <T>(url: string, data?: any) => apiRequest<T>(url, { method: 'PATCH', body: JSON.stringify(data) });
export const apiDelete = <T>(url: string) => apiRequest<T>(url, { method: 'DELETE' });