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
    // Another learner or lab is another answer: an old one never shows for it.
    // The page keeps the notice's place, so clearing it moves nothing.
    previousLab.value = ''
    if (!lab || !learner) return
    scenarioSessionService.getLaunchCheck(lab, learner).then(
      check => { if (pick === asked) previousLab.value = check.path_lock?.previous_scenario_title ?? '' },
      // Without the check, the start still goes: only the notice is left out.
      () => { if (pick === asked) previousLab.value = '' }
    )
  }, { immediate: true })

  return { previousLab }
}
