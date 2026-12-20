import { computed, type Ref } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useTranslations } from './useTranslations'
import { inAppPath } from '../utils/inAppPath'
import { CLASS_PAGE_NAMES } from '../router/classPages'

export interface BackTargetSources {
  /** An in-app path the caller named in `?returnTo=` (the lab editor's preview). */
  returnTo: Ref<string | null>
  /** The class a supervisor opened this terminal from (`?group=`). */
  supervisorGroup: string | null
  sessionId: string
  /** Read lazily: the page learns it shows a lab run after mounting. */
  isLabRun: () => boolean
}

// The pages a lab is commonly opened from, by route name. Any other page reads "Back".
const backLabelKeys: Record<string, string> = {
  Welcome: 'backTarget.home',
  MyLabs: 'backTarget.myLabs',
  MyMachines: 'backTarget.myMachines',
  TerminalSessions: 'backTarget.sessions',
  MyClasses: 'backTarget.myClasses',
  ScenarioEditor: 'backTarget.editor',
  ...Object.fromEntries(Object.values(CLASS_PAGE_NAMES).map(name => [name, 'backTarget.class']))
}

/**
 * Where the lab page's "back" leads, and what it says. The top link and the
 * end-of-session screen both read it, so they always agree.
 */
export function useBackTarget({ returnTo, supervisorGroup, sessionId }: BackTargetSources) {
  const router = useRouter()
  const { t } = useTranslations({
    en: {
      backTarget: {
        back: 'Back',
        home: 'Back to home',
        myLabs: 'Back to my labs',
        myMachines: 'Back to my machines',
        sessions: 'Back to My Sessions',
        myClasses: 'Back to my classes',
        class: 'Back to class',
        editor: 'Back to the editor'
      }
    },
    fr: {
      backTarget: {
        back: 'Retour',
        home: "Retour à l'accueil",
        myLabs: 'Retour à mes labs',
        myMachines: 'Retour à mes machines',
        sessions: 'Retour aux sessions',
        myClasses: 'Retour à mes classes',
        class: 'Retour à la classe',
        editor: "Retour à l'éditeur"
      }
    }
  })

  // vue-router keeps the previous page of this tab in the history state; it
  // survives a reload and is absent in a tab opened on this page directly.
  const cameFrom = inAppPath(window.history.state?.back)
  const cameFromName = cameFrom ? router.resolve(cameFrom).name : undefined

  const backTarget = computed<RouteLocationRaw>(() => {
    if (returnTo.value) return returnTo.value
    if (supervisorGroup) return `/classes/${supervisorGroup}/live?focus=${sessionId}`
    if (cameFrom) return cameFrom
    return { name: 'TerminalSessions' }
  })
  const backLabel = computed(() => {
    if (supervisorGroup) return t('backTarget.class')
    if (returnTo.value) return t('backTarget.back')
    if (cameFrom) return t(backLabelKeys[String(cameFromName)] ?? 'backTarget.back')
    return t('backTarget.sessions')
  })

  return { backTarget, backLabel }
}
