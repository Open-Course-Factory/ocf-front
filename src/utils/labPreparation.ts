/**
 * What the lab preparation screen shows, as ocf-core will report it: one part
 * per thing being prepared (the network, the system a browser downloads, each
 * machine), each in a state the front words in the learner's language.
 *
 * There is no runtime field (DESIGN.md §1): a runtime reports the states it
 * goes through, and the screen shows whichever parts and states it is sent.
 * Incus uses waiting, starting, copied, setup, ready; the browser adds
 * downloading (the system part), layers and plugging.
 */
import { formatChallengeDuration } from './challengeDuration'

export type LabPartState =
  | 'waiting'      // not started yet
  | 'starting'     // the machine boots, or the switches are being created
  | 'downloading'  // the browser downloads the system (progress in MB)
  | 'layers'       // the browser adds the machine's tools (progress in layers)
  | 'plugging'     // the machine is being plugged into its switches
  | 'copied'       // copied from a version prepared in advance: nothing to install
  | 'setup'        // its setup script runs
  | 'ready'
  | 'failed'

export type LabPartFailure = 'setup_failed' | 'timeout' | 'download_failed' | 'unknown'

export interface LabPreparationPart {
  kind: 'network' | 'system' | 'machine'
  /** The machine's name; unused on the network and system parts. */
  name: string
  /** The machine's colour, utils/labNetwork machineColor(order). */
  color?: string
  state: LabPartState
  /** Seconds in the current state, shown while it runs. */
  elapsedSeconds?: number
  /** downloading: MB; layers: layers. */
  progress?: { done: number, total: number }
  /** network: the switches; plugging: the switches the machine joins. */
  switches?: string[]
  /** copied: what the prepared version already has installed ("FRR"). */
  template?: string
  failure?: LabPartFailure
}

export interface LabPreparation {
  labTitle: string
  /** Seconds since the launch. */
  elapsedSeconds: number
  /** The lab's usual preparation time, from its recent runs; null without history. */
  estimateSeconds: number | null
  parts: LabPreparationPart[]
}

export type LabPartTone = 'waiting' | 'running' | 'done' | 'failed'

export function partTone(state: LabPartState): LabPartTone {
  if (state === 'waiting' || state === 'failed') return state
  if (state === 'copied' || state === 'ready') return 'done'
  return 'running'
}

export function preparationOutcome(parts: LabPreparationPart[]): 'preparing' | 'ready' | 'failed' {
  if (parts.some(p => p.state === 'failed')) return 'failed'
  if (parts.length && parts.every(p => partTone(p.state) === 'done')) return 'ready'
  return 'preparing'
}

/** A running clock: "0:12", "1:15". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/** An estimate as people say it: "30 s", "2 min", "2 min 30". */
export function formatEstimate(totalSeconds: number, locale: string): string {
  const step = totalSeconds < 60 ? 5 : 30
  const s = Math.max(step, Math.round(totalSeconds / step) * step)
  return s >= 60 && s % 60 === 0 ? `${s / 60} min` : formatChallengeDuration(s, locale)
}

// Past the estimate by this much, the screen says it is longer than usual
// rather than keep promising a time already gone.
const LONGER_MARGIN = 1.25

export function estimateKind(estimateSeconds: number | null, elapsedSeconds: number): 'none' | 'usual' | 'longer' {
  if (estimateSeconds === null) return 'none'
  return elapsedSeconds > estimateSeconds * LONGER_MARGIN ? 'longer' : 'usual'
}
