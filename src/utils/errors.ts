import { ApiClientError } from '../services/api';

/** Server messages are written for people; anything else is a connection problem. */
export function errorMessage(
  err: unknown,
  fallback = "Can't reach the store. Check your connection and try again.",
): string {
  return err instanceof ApiClientError ? err.message : fallback;
}
