export type Session = { token: string; user: { id: string; email: string } };
export const apiOrigin = import.meta.env.VITE_API_URL ?? '';

export async function api<T>(path: string, token?: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  let response: Response;
  try {
    // Declaring JSON without a body makes the server reject the request, including workstation revocation.
    response = await fetch(apiOrigin + '/v1' + path, {
      method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20_000),
    });
  } catch { throw new Error('Could not reach the server. Check your connection and try again.'); }
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => undefined);
  if (!response.ok) throw new Error(result?.message ?? `The server is unavailable (${response.status}). Try again.`);
  if (!result) throw new Error('The server returned an unexpected response.');
  return result;
}
