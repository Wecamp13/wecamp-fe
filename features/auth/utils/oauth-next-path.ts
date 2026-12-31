import { getSafeNextPath } from "./get-redirect-path";

const KEY = "petcare.oauth-next";

// Google sign-in leaves the app and the backend returns to a fixed address,
// so the return page waits in this browser tab.
export function saveOAuthNextPath(next: string | null): void {
  const safeNext = getSafeNextPath(next);
  if (safeNext) sessionStorage.setItem(KEY, safeNext);
  else sessionStorage.removeItem(KEY);
}

export function takeOAuthNextPath(): string | null {
  const next = getSafeNextPath(sessionStorage.getItem(KEY));
  sessionStorage.removeItem(KEY);
  return next;
}
