export type Session = { token: string; user: { id: string; email: string } };
export const apiOrigin = import.meta.env.VITE_API_URL ?? '';

export async function api<T>(path: string, token?: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  const response = await fetch(apiOrigin + '/v1' + path, {
    method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (!response.ok) throw new Error(result.message ?? 'Request failed');
  return result;
}
