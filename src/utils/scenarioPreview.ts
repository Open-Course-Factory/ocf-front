/**
 * The author's preview of a scenario (POST /scenarios/:id/preview): what the
 * editor sends, and which refusals it can explain in the author's language.
 */

/** The preview body. A step order of 0 is a real step and is sent. */
export function previewOptions(organizationId: string | undefined, fromStepOrder: number | null) {
  return {
    organization_id: organizationId,
    from_step_order: fromStepOrder ?? undefined
  }
}

/**
 * The editor's message for a refused preview, or null to show the backend's
 * own explanation.
 *
 * A 403 about the terminal budget is not a matter of rights: it has its own
 * sentence, in machines (useBudgetRejection). A 400 only means "unknown step" when
 * a step was asked for; otherwise it is a malformed request.
 */
export function previewRefusalKey(status: number | undefined, data: any, fromStepOrder: number | null): string | null {
  if (status === 400 && fromStepOrder !== null) return 'scenarioEditor.previewErrorUnknownStep'
  // A lab of several machines (scenarioLaunchController's lab run refusals).
  if (status === 403 && data?.reason === 'multi_machine_labs_off') return 'scenarioEditor.previewErrorMultiMachineLabsOff'
  if (status === 403 && data?.reason === 'too_many_machines') return 'scenarioEditor.previewErrorTooManyMachines'
  if (status === 429) return 'scenarioEditor.previewErrorLabStarting'
  // Its numbers are the message's {requested}, {used} and {quota}.
  if (status === 403 && data?.reason === 'disk_quota_exceeded') return 'scenarioEditor.previewErrorDiskQuota'
  if (status === 403 && data?.source !== 'budget') return 'scenarioEditor.previewErrorForbidden'
  if (status === 409 && data?.reason === 'session_exists') return 'scenarioEditor.previewErrorSessionExists'
  if (status === 422 && data?.reason === 'local_machine_unavailable') return 'scenarioEditor.previewErrorLocalMachineUnavailable'
  if (status === 422 && data?.reason === 'desktop_unavailable') return 'scenarioEditor.previewErrorDesktopUnavailable'
  if (status === 409 && data?.reason === 'local_machine_busy') return 'scenarioEditor.previewErrorLocalMachineBusy'
  return null
}

/**
 * Why a "Test this check" run was refused, as a key under `verifyTester`, or
 * 'noPreview' when the preview has to be (re)started first.
 *
 * 404 and 409 both mean the preview is no longer there to run on: gone, or
 * no longer active (POST /scenario-sessions/:id/test-verify).
 */
export function testVerifyRefusalKey(status: number | undefined, axiosCode?: string): string {
  if (status === 404 || status === 409) return 'noPreview'
  if (status === 403) return 'errorForbidden'
  if (status === 413) return 'errorTooLarge'
  if (status === 429) return 'errorRateLimited'
  if (axiosCode === 'ECONNABORTED') return 'errorTimeout'
  return 'errorFailed'
}
