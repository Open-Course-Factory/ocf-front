/**
 * The translation key for a launch ocf-core refuses because of the lab's
 * machines, '' for any other refusal (useScenarioRunRecovery names
 * those). Reasons from scenarioLaunchController: multi_machine_labs_off and
 * too_many_machines (403, more than the platform's 16 machines), a lab already starting for the learner (429), and
 * a lab that cannot start (422, no reason: tt-backend refused its machines, or
 * an older core's browser lab that needs a server), whose error_message names
 * the problem: the message shows it as {why}. A browser lab that needs a
 * server with its reason (isNeedsServerReason) reads as on its card, in
 * useLabAvailability. A lab whose extra disks the organization has no
 * room left for (403 disk_quota_exceeded) comes with its numbers, which the
 * message shows as {requested}, {used} and {quota}. A lab that needs its
 * desktop is refused (422 desktop_unavailable) where none can be shown, and
 * a browser lab in an organization that requires servers (422 servers_required).
 * On a free plan, a lab that runs on a server (422 needs_paid_plan), or one
 * whose browser cannot take it (422 needs_paid_plan_or_device). A lab a
 * locked learning path keeps closed (403 path_locked) names the lab to
 * complete first, which the message shows as {lab}; its source says whether a
 * class's path sets the order or a path the learner follows, which they can stop.
 */
export function labLaunchRefusalKey(err: any): string {
  const status = err?.response?.status
  const reason = err?.response?.data?.reason
  if (status === 403 && reason === 'multi_machine_labs_off') return 'runRecovery.multiMachineLabsOff'
  if (status === 403 && reason === 'too_many_machines') return 'runRecovery.tooManyMachines'
  if (status === 403 && reason === 'disk_quota_exceeded') return 'runRecovery.diskQuotaExceeded'
  if (status === 403 && reason === 'path_locked') return err.response.data.source === 'class' ? 'runRecovery.pathLockedClass' : 'runRecovery.pathLocked'
  if (status === 429) return 'runRecovery.labStarting'
  if (status === 422 && reason === 'desktop_unavailable') return 'runRecovery.desktopUnavailable'
  if (status === 422 && reason === 'servers_required') return 'runRecovery.serversRequired'
  if (status === 422 && reason === 'needs_paid_plan') return 'runRecovery.needsPaidPlan'
  if (status === 422 && reason === 'needs_paid_plan_or_device') return 'runRecovery.needsPaidPlanOrDevice'
  if (status === 422 && !reason) return 'runRecovery.cannotStart'
  return ''
}
