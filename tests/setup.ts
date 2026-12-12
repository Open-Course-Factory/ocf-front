/*
 * Global test setup.
 *
 * Components mounted by a test stay mounted unless the test unmounts them, and
 * a mounted component keeps whatever it started running. `useVisiblePolling`
 * (the class console, the progression view) installs a 30s interval on mount
 * and clears it on unmount, so a wrapper left behind keeps polling: into later
 * tests, where it inflates their call counts, and past the file's teardown,
 * where `document` no longer exists and the callback throws an uncaught
 * "document is not defined". Both were seen in CI — a suite could report every
 * test passing and still exit non-zero on the unhandled errors.
 *
 * Auto-unmounting after every test removes the whole class of failure at the
 * source, rather than asking each test to remember.
 */
import { afterEach } from 'vitest'
import { enableAutoUnmount } from '@vue/test-utils'

enableAutoUnmount(afterEach)

// Node shares a BroadcastChannel name across vitest's worker threads: a test
// file's sign-out (TokenService's 'ocf-session') would reach TokenServices in
// other files, some already torn down. Each file gets its own names.
const SharedBroadcastChannel = globalThis.BroadcastChannel
const testFileScope = crypto.randomUUID()
globalThis.BroadcastChannel = class extends SharedBroadcastChannel {
  constructor(name: string) {
    super(`${testFileScope}:${name}`)
  }
}

// Node's own Web Locks never granted a lock in tests that fake timers: here
// a lock is granted at once, and a test that needs another tab holding one says so.
Object.defineProperty(navigator, 'locks', {
  configurable: true,
  value: {
    request: (name: string, ...rest: [object, (lock: Lock) => unknown] | [(lock: Lock) => unknown]) =>
      Promise.resolve(rest.at(-1) as (lock: Lock) => unknown).then(granted => granted({ name, mode: 'exclusive' }))
  }
})
