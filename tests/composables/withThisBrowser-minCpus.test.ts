/** A lab whose machine needs several CPUs cannot run in a page that gives only one. */
import { describe, it, expect, afterEach } from 'vitest'
import { withThisBrowser } from '../../src/composables/useLabAvailability'
import type { AvailableScenario } from '../../src/services/domain/scenario'

const wasm = WebAssembly as unknown as Record<string, unknown>
const lab = { id: 'k3s', name: 'k3s', title: 'k3s', launchable: true, machine: 'local', local_machine_memory_mib: 1024, local_machine_min_cpus: 2 } as AvailableScenario

describe('withThisBrowser and the CPUs a lab needs', () => {
  afterEach(() => { delete wasm.promising; delete wasm.Suspending })

  it('makes a Local lab that needs two CPUs unavailable for the browser where the page gives one', () => {
    wasm.promising = () => {}
    wasm.Suspending = () => {}
    Object.defineProperty(globalThis, 'crossOriginIsolated', { value: false, configurable: true })

    expect(withThisBrowser(lab)).toMatchObject({ launchable: false, block_reason: 'local_machine_unavailable', local_machine_unavailable: 'browser' })
  })
})
