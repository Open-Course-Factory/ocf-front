/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Before a trainer starts a lab for one learner: the lab a learning path still
 * holds that learner behind, as ocf-core's launch check says (PathLockOf). The
 * trainer's start ignores the order; the page says so first.
 */
import { ref, watch, type Ref } from 'vue'
import { scenarioSessionService } from '../services/domain/scenario/scenarioSessionService'

export function useLearnerPathLock(scenarioId: Ref<string>, userId: Ref<string>) {
  /** The title of the lab to finish first; '' when nothing holds the learner, or it is not known. */
  const previousLab = ref('')

  // Only the answer to the latest pick counts, or a slow earlier one would overwrite it.
  let asked = 0
  watch([scenarioId, userId], ([lab, learner]) => {
    const pick = ++asked
    // The last answer stays until the next arrives: the notice does not blink.
    if (!lab || !learner) {
      previousLab.value = ''
      return
    }
    scenarioSessionService.getLaunchCheck(lab, learner).then(
      check => { if (pick === asked) previousLab.value = check.path_lock?.previous_scenario_title ?? '' },
      // Without the check, the start still goes: only the notice is left out.
      () => {}
    )
  }, { immediate: true })

  return { previousLab }
}
