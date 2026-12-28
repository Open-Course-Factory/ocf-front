import { describe, it, expect } from 'vitest'
import { labLaunchRefusalKey } from '../../src/utils/labLaunchRefusal'

const refusal = (status: number, data: Record<string, unknown> = {}) => ({ response: { status, data } })

describe('labLaunchRefusalKey', () => {
  it('names the refusals of a lab of several machines', () => {
    expect(labLaunchRefusalKey(refusal(403, { reason: 'multi_machine_labs_off' }))).toBe('runRecovery.multiMachineLabsOff')
    expect(labLaunchRefusalKey(refusal(403, { reason: 'too_many_machines' }))).toBe('runRecovery.tooManyMachines')
    expect(labLaunchRefusalKey(refusal(429))).toBe('runRecovery.labStarting')
    // ocf-core names the problem itself (tt-backend's validation, a machine
    // the browser cannot run): the message carries it as {why}.
    expect(labLaunchRefusalKey(refusal(422, { error_message: 'needs containers' }))).toBe('runRecovery.cannotStart')
  })

  it('names a lab whose extra disks the organization has no room left for', () => {
    expect(labLaunchRefusalKey(refusal(403, { reason: 'disk_quota_exceeded', disk_quota_gb: 10, disk_used_gb: 4, disk_requested_gb: 8 })))
      .toBe('runRecovery.diskQuotaExceeded')
  })

  it('names a lab that needs a desktop the run could not show: trying again changes nothing', () => {
    expect(labLaunchRefusalKey(refusal(422, { reason: 'desktop_unavailable' }))).toBe('runRecovery.desktopUnavailable')
  })

  it('names a browser lab refused by an organization that requires servers', () => {
    expect(labLaunchRefusalKey(refusal(422, { reason: 'servers_required' }))).toBe('runRecovery.serversRequired')
  })

  it('names a lab the free plan cannot run: on a server, or in a browser that cannot take it', () => {
    expect(labLaunchRefusalKey(refusal(422, { reason: 'needs_paid_plan' }))).toBe('runRecovery.needsPaidPlan')
    expect(labLaunchRefusalKey(refusal(422, { reason: 'needs_paid_plan_or_device' }))).toBe('runRecovery.needsPaidPlanOrDevice')
  })

  it('names a lab a locked learning path keeps closed until the lab before it is completed', () => {
    expect(labLaunchRefusalKey(refusal(403, { reason: 'path_locked', previous_scenario_title: 'Les fichiers' }))).toBe('runRecovery.pathLocked')
  })

  it('names the lab to finish first without the way out when the class, not a follow, sets the order', () => {
    expect(labLaunchRefusalKey(refusal(403, { reason: 'path_locked', source: 'follow' }))).toBe('runRecovery.pathLocked')
    expect(labLaunchRefusalKey(refusal(403, { reason: 'path_locked', source: 'class' }))).toBe('runRecovery.pathLockedClass')
  })

  it('leaves every other refusal to the existing messages', () => {
    expect(labLaunchRefusalKey(refusal(422, { reason: 'local_machine_unavailable' }))).toBe('')
    expect(labLaunchRefusalKey(refusal(403, { reason: 'not_in_plan' }))).toBe('')
    expect(labLaunchRefusalKey(refusal(403))).toBe('')
    expect(labLaunchRefusalKey(new Error('network'))).toBe('')
  })
})
