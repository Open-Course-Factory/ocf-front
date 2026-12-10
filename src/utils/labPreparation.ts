/**
 * What the lab preparation screen shows: one part per thing being prepared
 * (the network, the system a browser loads, each machine), each in a state
 * the front words in the learner's language.
 *
 * There is no runtime field (DESIGN.md §1): the screen shows whichever parts
 * and states it is sent. Each state is one that ocf-core or the run's page
 * can observe; what a browser machine reads of its disk image is not, so no
 * state promises a size for it.
 */
import { formatChallengeDuration } from './challengeDuration'

/** The switches that link the machines. A lab without switches sends no network part. */
export type NetworkPart = { kind: 'network', switches: string[], state: 'starting' | 'ready' }

/** The Linux kernel a browser loads once for all its machines. */
export type SystemPart = { kind: 'system' } & (
  | { state: 'loading', loadedMB: number } // read so far; the server compresses it, so there is no total
  | { state: 'ready' | 'failed' }
)

export type MachinePart = {
  kind: 'machine'
  name: string
  /** utils/labNetwork machineColor(order). */
  color?: string
} & (
  | { state: 'waiting' }                         // for the system part: it cannot boot before
  | { state: 'starting' | 'setup' | 'ready' }
  | { state: 'plugging', switches: string[] }    // the switches it joins
  | { state: 'copied', preinstalled?: string }   // ready without a setup; what its template brings ("FRR")
  | { state: 'failed', failure: 'boot_failed' | 'setup_failed' }
)

/** elapsedSeconds: how long the part has been in its state, shown while it runs. */
export type LabPreparationPart = (NetworkPart | SystemPart | MachinePart) & { elapsedSeconds?: number }

export type LabPartState = LabPreparationPart['state']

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

export function preparationOutcome(parts: { state: LabPartState }[]): 'preparing' | 'ready' | 'failed' {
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
