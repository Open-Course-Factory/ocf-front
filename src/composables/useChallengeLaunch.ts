/**
 * A challenge's preparation from the click: while ocf-core is asked for a
 * machine (the challenge's page), then until the run is first read (its
 * player). The run's own preparation goes on from it, on the same clock.
 */
import { computed } from 'vue'
import { useTranslations } from './useTranslations'
import { useLaunchPreparation } from './useLabPreparation'
import { launchParts } from '../utils/labPreparation'

/** askedAt: when the visitor clicked, null once there is nothing to wait for. */
export function useChallengeLaunch(challenge: () => string, askedAt: () => number | null) {
  const { t } = useTranslations({
    en: {
      challengeLaunch: {
        title: 'Preparing the challenge "{challenge}"',
        note: 'The clock starts when your terminal opens.'
      }
    },
    fr: {
      challengeLaunch: {
        title: 'Préparation du défi "{challenge}"',
        note: 'Le chrono part quand votre terminal s\'ouvre.'
      }
    }
  })
  // A challenge has one machine, in the visitor's browser.
  const asked = useLaunchPreparation(computed(() => {
    const startedAt = askedAt()
    return startedAt === null ? null : { labTitle: challenge(), estimateSeconds: null, parts: launchParts({ machines: [{}] }, true), startedAt }
  }))
  return {
    asked,
    title: computed(() => t('challengeLaunch.title', { challenge: challenge() })),
    note: computed(() => t('challengeLaunch.note'))
  }
}
