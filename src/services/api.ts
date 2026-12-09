import { Platform } from 'react-native';

export const API_ORIGIN = Platform.select({
  android: 'http://10.0.2.2:5000',
  ios: 'http://localhost:5000',
  default: 'http://localhost:5000',
});

export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

export function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url}`;
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let getTokens: () => { accessToken: string | null; refreshToken: string | null } = () => ({
  accessToken: null,
  refreshToken: null,
});
let onTokensRefreshed: (accessToken: string, refreshToken: string) => void = () => {};
let onAuthFailure: () => void = () => {};

export function configureMobileApiAuth(handlers: {
  getTokens: () => { accessToken: string | null; refreshToken: string | null };
  onTokensRefreshed: (accessToken: string, refreshToken: string) => void;
  onAuthFailure: () => void;
}) {
  getTokens = handlers.getTokens;
  onTokensRefreshed = handlers.onTokensRefreshed;
  onAuthFailure = handlers.onAuthFailure;
}

async function tryRefresh(): Promise<string | null> {
  const { refreshToken } = getTokens();
  if (!refreshToken) return null;

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const newAccess = json?.data?.accessToken as string | undefined;
    const newRefresh = json?.data?.refreshToken as string | undefined;
    if (newAccess && newRefresh) {
      onTokensRefreshed(newAccess, newRefresh);
      return newAccess;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers: customHeaders, ...rest } = options;
  const { accessToken } = getTokens();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  });

  if (res.status === 401 && !skipAuthRefresh) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers.Authorization = `Bearer ${refreshed}`;
      res = await fetch(`${API_BASE_URL}${path}`, {
        ...rest,
        headers,
      });
    } else {
      onAuthFailure();
    }
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      json?.error?.message || 'Request failed',
      json?.error?.code || 'ERROR',
    );
  }

  return json as T;
}
