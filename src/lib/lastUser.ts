/**
 * Remembers the last GitHub username a visitor typed, in this browser only,
 * so the nav's garden and year links follow them instead of the featured account.
 */
const KEY = 'commit-garden:last-user';
export const LAST_USER_EVENT = 'commit-garden:last-user';

export function readLastUser(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveLastUser(username: string): void {
  try {
    window.localStorage.setItem(KEY, username);
  } catch {
    /* private mode or storage blocked: links fall back to the featured account */
  }
  window.dispatchEvent(new Event(LAST_USER_EVENT));
}
