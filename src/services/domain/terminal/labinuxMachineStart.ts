/** How long a machine may take to be up in the learner's browser, on a slow or busy computer. */
export const MACHINE_START_TIMEOUT_MS = 180_000

/** `starting`, or a failure once a machine has had its time to start. */
export function withinStartLimit<T>(starting: Promise<T>, what: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${what} did not start within ${MACHINE_START_TIMEOUT_MS / 1000} s`)), MACHINE_START_TIMEOUT_MS)
  })
  return Promise.race([starting, limit]).finally(() => clearTimeout(timer))
}
