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

const labelKeyOf = (routeName: unknown) => backLabelKeys[String(routeName)] ?? 'backTarget.back'

/**
 * Where the lab page's "back" leads, and what it says. The top link and the
 * end-of-session screen both read it, so they always agree.
 */
export function useBackTarget({ returnTo, supervisorGroup, sessionId, isLabRun }: BackTargetSources) {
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
  // Another lab page (a relaunch) and the login page are not where the person
  // wants to go back to.
  const previousPath = inAppPath(window.history.state?.back)
  const previous = previousPath ? router.resolve(previousPath) : null
  const cameFrom = previous && previous.meta.requiresAuth && previous.name !== 'TerminalSessionView' ? previousPath : null
  const cameFromName = previous?.name

  const back = computed<{ to: RouteLocationRaw; labelKey: string }>(() => {
    // A supervisor's link names the class even when returnTo picks the class page.
    if (returnTo.value) return { to: returnTo.value, labelKey: supervisorGroup ? 'backTarget.class' : 'backTarget.back' }
    if (supervisorGroup) return { to: `/classes/${supervisorGroup}/live?focus=${sessionId}`, labelKey: 'backTarget.class' }
    if (cameFrom) return { to: cameFrom, labelKey: labelKeyOf(cameFromName) }
    const fallback = isLabRun() ? 'MyLabs' : 'TerminalSessions'
    return { to: { name: fallback }, labelKey: labelKeyOf(fallback) }
  })

  return {
    backTarget: computed(() => back.value.to),
    backLabel: computed(() => t(back.value.labelKey))
  }
}
