/**
 * The run a visitor without an account plays on a public challenge (/challenges/N).
 * ocf-core hands it a token that opens that run's routes only
 * (/scenario-sessions/<run>/..., src/auth: AllowGuest), so the axios
 * interceptor sends it on those URLs and nowhere else. Kept in sessionStorage:
 * it lives as long as the tab, like the machine that runs in it.
 */
import { ref } from 'vue'

export interface GuestRun {
  number: number
  run: string
  token: string
  expiresAt: string
}

const KEY = 'ocf_guest_run'

/** Set when ocf-core refused the guest token (401): the run is over. */
export const guestRunExpired = ref(false)

export function saveGuestRun(run: GuestRun): void {
  sessionStorage.setItem(KEY, JSON.stringify(run))
  guestRunExpired.value = false
}

export function loadGuestRun(): GuestRun | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) || 'null')
  } catch {
    return null
  }
}

export function clearGuestRun(): void {
  sessionStorage.removeItem(KEY)
}

/** Whether run is this tab's visitor's: only the routes of the run itself answer them. */
export function isGuestRun(run: string): boolean {
  return loadGuestRun()?.run === run
}

/** The guest token when url is one of the guest run's routes, else null. */
export function guestTokenFor(url: string | undefined): string | null {
  const run = loadGuestRun()
  if (!run || !url) return null
  const path = url.replace(/^\//, '')
  return path.startsWith(`scenario-sessions/${run.run}/`) ? run.token : null
}
