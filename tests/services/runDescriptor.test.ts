/**
 * What runs a run's machines, as ocf-core says it (runtime, capabilities,
 * console route). A response without it (an older ocf-core, demo mode) gets
 * today's answer from the session id.
 */
import { describe, it, expect } from 'vitest'
import { describeRun } from '../../src/services/domain/terminal/runDescriptor'

describe('describeRun', () => {
  it('reads what ocf-core sent', () => {
    const capabilities = {
      supervision: false, command_history: true, exposed_ports: false, rewiring: true,
      packet_capture: true, persistence: false, needs_device_fit: false
    }
    const run = describeRun('sess-1', { runtime: 'incus', capabilities, console: { kind: 'in_page' } })
    expect(run).toEqual({ runtime: 'incus', capabilities, console: { kind: 'in_page' } })
  })

  it('answers a server machine for a response without a descriptor', () => {
    const run = describeRun('sess-1', {})
    expect(run.runtime).toBe('incus')
    expect(run.console).toEqual({ kind: 'proxied', url: '/api/v1/terminals/sess-1/console' })
    expect(run.capabilities.command_history).toBe(true)
    expect(run.capabilities.supervision).toBe(true)
  })

  it('answers a browser machine for a local- id without a descriptor', () => {
    const run = describeRun('local-abc')
    expect(run.runtime).toBe('local')
    expect(run.console).toEqual({ kind: 'in_page' })
    expect(run.capabilities.command_history).toBe(false)
    expect(run.capabilities.needs_device_fit).toBe(true)
    // As ocf-core's BrowserCapabilities: cables are cut in the page, which sees every frame.
    expect(run.capabilities.rewiring).toBe(true)
    expect(run.capabilities.packet_capture).toBe(true)
  })

  it('takes an empty runtime for no descriptor, not for a runtime that can do nothing', () => {
    const none = {
      supervision: false, command_history: false, exposed_ports: false, rewiring: false,
      packet_capture: false, persistence: false, needs_device_fit: false
    }
    const run = describeRun('sess-1', { runtime: '', capabilities: none })
    expect(run.runtime).toBe('incus')
    expect(run.capabilities.command_history).toBe(true)
  })

  it('derives the console from the runtime sent when the response has no route', () => {
    expect(describeRun('sess-1', { runtime: 'local' }).console).toEqual({ kind: 'in_page' })
  })
})
