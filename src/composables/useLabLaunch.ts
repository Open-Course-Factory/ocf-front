/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Playing a lab from a list of labs: launching it, rebuilding or starting over
 * its run, and what the launch prepares meanwhile. From the first click, every
 * other launch waits. A refused launch reloads the list: it may predate a run
 * it did not show, or the run changed.
 */
import { computed, ref, shallowRef, type Ref } from 'vue'
import { useLaunchPreparation } from './useLabPreparation'
import type { MyLab } from './useMyLabs'
import { useScenarioRunRecovery } from './useScenarioRunRecovery'
import type { AvailableScenario } from '../services/domain/scenario'
import { describeRun } from '../services/domain/terminal/runDescriptor'
import { launchParts } from '../utils/labPreparation'

export function useLabLaunch(organizationId: Ref<string>, reload: () => Promise<unknown>) {
  const { rebuild, launch, cancelLaunch, launchAskedAt, isAskingLaunch, startOver } = useScenarioRunRecovery()

  /** The lab being launched or recovered. */
  const busyLabId = ref('')
  async function whileBusy(lab: MyLab, action: () => Promise<unknown>) {
    busyLabId.value = lab.id
    try {
      await action()
    } finally {
      busyLabId.value = ''
    }
  }

  // What the launch being asked prepares, from its lab: the run page goes on from
  // it. None from an older ocf-core, which leaves the phases.
  const launched = shallowRef<{ scenario: AvailableScenario, title: string } | null>(null)
  const launchPreparation = useLaunchPreparation(computed(() => {
    const asked = launched.value
    if (launchAskedAt.value === null || !asked?.scenario.preparation) return null
    const inPage = describeRun(null, { runtime: asked.scenario.machine }).console.kind !== 'proxied'
    return {
      labTitle: asked.title,
      estimateSeconds: asked.scenario.preparation.usual_seconds ?? null,
      parts: launchParts(asked.scenario.preparation, inPage),
      startedAt: launchAskedAt.value
    }
  }))

  async function start(lab: MyLab, locale: string, title: string) {
    const { scenario, run } = lab
    launched.value = scenario && { scenario, title }
    const options = scenario
      ? { organization_id: organizationId.value || undefined, locale: locale || undefined, local_machine_unavailable: scenario.local_machine_unavailable }
      // Not offered here: it starts again where, and in the language, it was played.
      : { organization_id: run?.organization_id, locale: run?.locale }
    if (!await launch(lab.id, options)) await reload()
  }

  const handleLaunch = (lab: MyLab, locale: string, title: string) => whileBusy(lab, () => start(lab, locale, title))

  const handleRebuild = (lab: MyLab) => whileBusy(lab, async () => {
    if (!await rebuild(lab.run!.id)) await reload()
  })

  const handleStartOver = (lab: MyLab, locale: string, title: string) =>
    whileBusy(lab, () => startOver(lab.run!.id, () => start(lab, locale, title)))

  return { busyLabId, handleLaunch, handleRebuild, handleStartOver, isAskingLaunch, cancelLaunch, launchPreparation }
}
