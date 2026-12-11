/**
 * A lab's instructions, its equipment and its drawing in their own window,
 * while its machines keep the page.
 *
 * The page owns the run: its machines, its cables, its end. It says what they
 * are now (InstructionsState), whole, each time something changes. The window
 * shows the step and asks for the rest: a command typed, a machine opened, a
 * cable cut. They speak by postMessage, to this site only; a visitor's token
 * goes to the window the same way, and never in an address.
 */
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { POP_IN_MESSAGE, usePopupWindow } from './usePopupWindow'
import { saveGuestRun, type GuestRun } from '../services/auth/guestRun'
import type { ScenarioAudience } from '../components/Terminal/scenarioAudience'
import type { LabRunNetworkState } from '../types/labRun'
import type { RunHeadline } from '../types/runRuntime'

/** What the page says of its run: all the window needs to draw itself. */
export interface InstructionsState {
  run: string
  /** This load of the page: a new one knows nothing of its lab until the instructions say it. */
  page: number
  title: string
  status: string | null
  /** The run goes on: its steps can be answered. */
  isActive: boolean
  /** The run waits for Resume, on the page. */
  pause: 'paused' | 'rebuild' | null
  audience?: ScenarioAudience
  clockStartedAt?: string | null
  headline?: RunHeadline
  /** The machine a clicked command is typed on, when it has a name. */
  machine: { name: string, color?: string } | null
  /** A lab of several machines: its network, and what the last cable click did. */
  network: LabRunNetworkState | null
  cableStatus?: { tone: string, text: string }
  /** Where the page is, to open it again. */
  pageUrl: string
  /** Closing the page ends the run: there is no progress to come back to. */
  endsWithPage: boolean
  guestRun: GuestRun | null
}

type Ask = [name: string, ...args: unknown[]]
// What they say travels as text: a window takes no reactive object.
type Message =
  | { labinuxInstructions: 'hello' | 'leaving' }
  | { labinuxInstructions: 'ask', ask: string }
  | { labinuxInstructions: 'state', state: string }

const send = (to: Window | null, message: Message) => to?.postMessage(message, window.location.origin)

/** Listens to this site's windows for as long as the component lives. */
function useMessages(hear: (data: any, from: Window | null) => void) {
  const onMessage = (event: MessageEvent) => {
    if (event.origin === window.location.origin) hear(event.data, event.source as Window | null)
  }
  onMounted(() => window.addEventListener('message', onMessage))
  onBeforeUnmount(() => window.removeEventListener('message', onMessage))
}

const SIZE_KEY = 'labinux-instructions-size'
const DEFAULT_SIZE = { width: 722, height: 800 }

/** Beside the page, at the size it was last given. */
function windowFeatures(): string {
  let size = DEFAULT_SIZE
  try {
    size = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null') ?? DEFAULT_SIZE
  } catch {
    // Not a size: the default one.
  }
  return `popup,width=${size.width},height=${size.height},left=${window.screenX + window.outerWidth},top=${window.screenY}`
}

/** The page's side. on: does what the window asks. */
export function useInstructionsWindow(state: () => Omit<InstructionsState, 'page'>, on: (...ask: Ask) => void) {
  const { popup, open, adopt, close } = usePopupWindow()

  const page = Math.random()
  // The same text is not sent twice.
  const said = computed(() => JSON.stringify({ ...state(), page }))
  const say = () => send(popup.value, { labinuxInstructions: 'state', state: said.value })
  watch(said, say)

  useMessages((data, from) => {
    if (!from) return
    if (data?.labinuxInstructions === 'hello') {
      // Its first word, or this page reloaded under it.
      if (popup.value !== from) adopt(from)
      say()
    } else if (data?.labinuxInstructions === 'ask' && from === popup.value) on(...JSON.parse(data.ask) as Ask)
  })

  // The window outlives a reload, and the new page of a run rebuilt on another
  // terminal: it waits for that page.
  const leave = () => state().endsWithPage ? close() : send(popup.value, { labinuxInstructions: 'leaving' })
  onMounted(() => window.addEventListener('pagehide', leave))
  onBeforeUnmount(() => {
    window.removeEventListener('pagehide', leave)
    leave()
  })

  return {
    /** The instructions are in their window. */
    isAway: computed(() => popup.value !== null),
    open: () => open(`${window.location.origin}/lab-instructions/${state().run}`, `labinux-instructions-${state().run}`, windowFeatures()),
    close
  }
}

const HELLO_MS = 300
/** A page that has not come back by then was left, not reloaded. */
const RELOAD_MS = 10_000

/** The window's side: the page it belongs to. */
export function useLabPage() {
  const page = shallowRef<Window | null>(window.opener)
  const state = shallowRef<InstructionsState | null>(null)
  const link = ref<'reloading' | 'linked' | 'closed'>('reloading')
  let lostAt = Date.now()

  function lose() {
    link.value = 'reloading'
    lostAt = Date.now()
  }

  useMessages((data, from) => {
    if (data === POP_IN_MESSAGE) return window.close()
    // From no one: the page's document was gone when its last word arrived.
    if (data?.labinuxInstructions === 'leaving' && (!from || from === page.value)) return lose()
    if (from !== page.value) return
    if (data?.labinuxInstructions !== 'state') return
    const said = JSON.parse(data.state) as InstructionsState
    // Before the instructions load: their calls take the visitor's token from here.
    if (said.guestRun) saveGuestRun(said.guestRun)
    state.value = said
    link.value = 'linked'
  })

  // A page that closes says nothing, and one that comes back does not know
  // this window: ask for both.
  const timer = setInterval(() => {
    if (!page.value || page.value.closed) link.value = 'closed'
    else if (link.value !== 'linked') {
      if (Date.now() - lostAt > RELOAD_MS) link.value = 'closed'
      send(page.value, { labinuxInstructions: 'hello' })
    }
  }, HELLO_MS)
  onMounted(() => send(page.value, { labinuxInstructions: 'hello' }))

  const keepSize = () => localStorage.setItem(SIZE_KEY, JSON.stringify({ width: window.innerWidth, height: window.innerHeight }))
  window.addEventListener('resize', keepSize)
  onBeforeUnmount(() => {
    clearInterval(timer)
    window.removeEventListener('resize', keepSize)
  })

  return {
    state,
    link,
    ask(...ask: Ask) {
      send(page.value, { labinuxInstructions: 'ask', ask: JSON.stringify(ask) })
      // The learner goes on there; a browser may refuse.
      if (ask[0] === 'paste-command') page.value?.focus()
    },
    reopen() {
      if (!state.value) return
      page.value = window.open(state.value.pageUrl)
      lose()
    }
  }
}
