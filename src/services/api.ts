import { Platform } from 'react-native';

export const API_ORIGIN = Platform.select({
  android: 'http://10.0.2.2:5000',
  ios: 'http://localhost:5000',
  default: 'http://localhost:5000',
});

export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

/** Sizes the API keeps resized copies at (emapi imageVariants.ts). */
const MEDIA_WIDTHS = [160, 320, 480, 720, 1080];

/**
 * Full address of an uploaded picture. With `pixelWidth`, a copy about that wide is asked for,
 * so a card downloads a few kilobytes instead of the multi-megabyte original.
 */
export function resolveMediaUrl(url?: string, pixelWidth?: number): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  if (pixelWidth && url.startsWith('/api/v1/media/') && !url.includes('?')) {
    const width =
      MEDIA_WIDTHS.find(w => w >= pixelWidth) ??
      MEDIA_WIDTHS[MEDIA_WIDTHS.length - 1];
    return `${API_ORIGIN}${url}?w=${width}`;
  }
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

let getTokens: () => {
  accessToken: string | null;
  refreshToken: string | null;
} = () => ({
  accessToken: null,
  refreshToken: null,
});
let onTokensRefreshed: (
  accessToken: string,
  refreshToken: string,
) => void = () => {};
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

async function requestRefresh(): Promise<string | null> {
  const { refreshToken } = getTokens();
  if (!refreshToken) return null;

  // A dropped connection rejects here and reaches the caller as a network error. Only an
  // answer from the server may end the session.
  const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  if (res.status >= 500)
    throw new ApiClientError(
      res.status,
      'The store is having trouble. Try again.',
    );
  if (!res.ok) return null;
  const json = await res.json().catch(() => null);
  const newAccess = json?.data?.accessToken as string | undefined;
  const newRefresh = json?.data?.refreshToken as string | undefined;
  if (!newAccess || !newRefresh) return null;
  onTokensRefreshed(newAccess, newRefresh);
  return newAccess;
}

const READ_TIMEOUT_MS = 15000;

/**
 * React Native's fetch can wait forever on an unreachable server, so reads give up after a while.
 * Writes never do: cutting off a checkout would hide an order that went through.
 */
async function send(
  path: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<{ res: Response; json: any }> {
  const isRead = !init.method || init.method === 'GET';
  const controller = new AbortController();
  const timer = isRead
    ? setTimeout(() => controller.abort(), timeoutMs)
    : undefined;
  try {
    const res = await fetch(
      `${API_BASE_URL}${path}`,
      isRead ? { ...init, signal: controller.signal } : init,
    );
    return { res, json: await res.json().catch(() => null) };
  } finally {
    clearTimeout(timer);
  }
}

let refreshInFlight: Promise<string | null> | null = null;

/**
 * Refresh tokens are single-use, so requests that expire together must share one refresh;
 * a second attempt with the spent token would sign the user out.
 */
function tryRefresh(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = requestRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  options: Omit<RequestInit, 'signal'> & {
    skipAuthRefresh?: boolean;
    timeoutMs?: number;
  } = {},
): Promise<T> {
  const {
    skipAuthRefresh,
    timeoutMs = READ_TIMEOUT_MS,
    headers: customHeaders,
    ...rest
  } = options;
  const { accessToken } = getTokens();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(customHeaders as Record<string, string>),
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let { res, json } = await send(path, { ...rest, headers }, timeoutMs);

  if (res.status === 401 && !skipAuthRefresh) {
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers.Authorization = `Bearer ${refreshed}`;
      ({ res, json } = await send(path, { ...rest, headers }, timeoutMs));
    } else {
      onAuthFailure();
    }
  }

  if (!res.ok) {
    throw new ApiClientError(
      res.status,
      json?.error?.message || 'Request failed',
      json?.error?.code || 'ERROR',
    );
  }

  return json as T;
}
