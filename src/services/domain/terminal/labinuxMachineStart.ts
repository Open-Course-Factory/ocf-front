/** How long a machine may take to be up in the learner's browser, on a slow or busy computer. */
export const MACHINE_START_TIMEOUT_MS = 180_000

/** A computer too slow, or too busy, to start its machine in time. */
export class MachineTooSlow extends Error {}

/** `starting`, or a MachineTooSlow once the machine has had its time to start. */
export function withinStartLimit<T>(starting: Promise<T>, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new MachineTooSlow(`${what} did not start within ${MACHINE_START_TIMEOUT_MS / 1000} s`)), MACHINE_START_TIMEOUT_MS)
  })
  return Promise.race([starting, limit]).finally(() => clearTimeout(timer))
}
