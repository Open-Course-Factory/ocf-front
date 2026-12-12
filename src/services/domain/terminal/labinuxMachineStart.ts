/** How long a machine may take to be up in the learner's browser, on a slow or busy computer. */
export const MACHINE_START_TIMEOUT_MS = 180_000

/** A computer too slow, or too busy, to start its machine in time. */
export class MachineTooSlow extends Error {}

/**
 * `starting`, or a MachineTooSlow once the machine has had its time to start:
 * until `startBy` (a time in ms), which every stage of one machine's start
 * shares; absent, the whole limit from now.
 */
export function withinStartLimit<T>(starting: Promise<T>, what: string, startBy = Date.now() + MACHINE_START_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new MachineTooSlow(`${what} did not start within ${MACHINE_START_TIMEOUT_MS / 1000} s`)), Math.max(0, startBy - Date.now()))
  })
  return Promise.race([starting, limit]).finally(() => clearTimeout(timer))
}
