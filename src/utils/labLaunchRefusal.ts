/**
 * The translation key for a launch ocf-core refuses because the lab has
 * several machines, '' for any other refusal (useScenarioRunRecovery names
 * those). Reasons from scenarioLaunchController: multi_machine_labs_off and
 * too_many_machines (403), a lab already starting for the learner (429), and
 * a lab the browser cannot run (422, no reason: several machines, an exam, or
 * a desktop that is switched off).
 */
export function labLaunchRefusalKey(err: any): string {
  const status = err?.response?.status
  const reason = err?.response?.data?.reason
  if (status === 403 && reason === 'multi_machine_labs_off') return 'runRecovery.multiMachineLabsOff'
  if (status === 403 && reason === 'too_many_machines') return 'runRecovery.tooManyMachines'
  if (status === 429) return 'runRecovery.labStarting'
  if (status === 422 && !reason) return 'runRecovery.cannotRunInBrowser'
  return ''
}
