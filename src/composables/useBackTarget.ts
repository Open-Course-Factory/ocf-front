import { computed, provide, type ComputedRef, type InjectionKey, type Ref } from 'vue'
import { useRouter, type RouteLocationRaw } from 'vue-router'
import { useTranslations } from './useTranslations'
import { inAppPath } from '../utils/inAppPath'
import { CLASS_PAGE_NAMES } from '../router/classPages'

/** Where "back" leads from the lab page, and what it says. */
export interface BackLink {
  target: ComputedRef<RouteLocationRaw>
  label: ComputedRef<string>
  /** The route name of the target, when known: tells two links to the same page apart. */
  pageName: ComputedRef<string | undefined>
}

/** Provided by the lab page, so the end screens inside it lead to the same page. */
export const BACK_LINK: InjectionKey<BackLink> = Symbol('backLink')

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

const labelKeyOf = (routeName?: string) => (routeName && backLabelKeys[routeName]) || 'backTarget.back'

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
  // My Labs filtered to one class (`?class=`, from a class card) reads as that class.
  const isClassLabs = previous?.name === 'MyLabs' && !!previous.query.class
  const cameFromName = isClassLabs ? CLASS_PAGE_NAMES.scenarios : previous?.name?.toString()

  const back = computed<{ to: RouteLocationRaw; pageName?: string }>(() => {
    if (returnTo.value) return { to: returnTo.value }
    if (supervisorGroup) return { to: `/classes/${supervisorGroup}/live?focus=${sessionId}`, pageName: CLASS_PAGE_NAMES.live }
    if (cameFrom) return { to: cameFrom, pageName: cameFromName }
    const fallback = isLabRun() ? 'MyLabs' : 'TerminalSessions'
    return { to: { name: fallback }, pageName: fallback }
  })

  const backLink: BackLink = {
    target: computed(() => back.value.to),
    // A supervisor's link names the class even when returnTo picks the class page.
    label: computed(() => t(supervisorGroup ? 'backTarget.class' : labelKeyOf(back.value.pageName))),
    pageName: computed(() => back.value.pageName)
  }
  provide(BACK_LINK, backLink)
  return backLink
}
