/**
 * The public challenges' measurement, for platform administrators
 * (GET /challenge-stats). ocf-core may leave out a row that counts nothing;
 * the page shows every device, source, reason and channel, at zero if need be.
 */
import axios from 'axios'
import { SHARE_CHANNELS, VIEW_SOURCES } from './challengeEvents'
import type { LocalMachineUnavailable } from '../terminal/localMachineFit'
import type { ChallengeLevel } from './publicChallengeService'

const STAT_DEVICES = ['desktop', 'tablet', 'phone', 'unknown'] as const
const STAT_LEVELS: ChallengeLevel[] = ['discovery', 'expert']
const REFUSAL_REASONS: LocalMachineUnavailable[] = ['device', 'browser', 'memory']

export interface DeviceFunnel {
  device: string
  view: number
  refused: number
  start: number
  full: number
  ready: number
  finish: number
}

interface Count { count: number }

export interface LevelFunnel {
  level: ChallengeLevel
  start: number
  ready: number
  finish: number
}

export interface ChallengeStats {
  number: number
  title_fr: string
  title_en: string
  publish_at: string
  by_device: DeviceFunnel[]
  views_by_source: (Count & { source: string })[]
  refusals: (Count & { reason: string })[]
  shares: (Count & { channel: string })[]
  trainer_cta: number
  /** Runs per level; counts from before the levels are in by_device only. */
  by_level?: Partial<LevelFunnel>[]
}

const NO_FUNNEL = { view: 0, refused: 0, start: 0, full: 0, ready: 0, finish: 0 }

/** The funnel of every device, in a fixed order, zero where ocf-core sent none. */
export function funnelByDevice(stats: ChallengeStats): DeviceFunnel[] {
  return STAT_DEVICES.map(device => ({ ...NO_FUNNEL, ...(stats.by_device ?? []).find(f => f.device === device), device }))
}

/** The funnel of each level ocf-core counted, discovery first, zero where it sent none. */
export function funnelByLevel(stats: ChallengeStats): LevelFunnel[] {
  return STAT_LEVELS.flatMap(level => {
    const counted = (stats.by_level ?? []).find(f => f.level === level)
    return counted ? [{ start: 0, ready: 0, finish: 0, ...counted, level }] : []
  })
}

/** One count per key, in the keys' order, zero where ocf-core sent none. */
function countsOf<K extends string>(keys: readonly string[], rows: (Count & Record<K, string>)[] | undefined, key: K): [string, number][] {
  return keys.map(k => [k, (rows ?? []).find(r => r[key] === k)?.count ?? 0])
}

export const sourceCounts = (s: ChallengeStats) => countsOf(VIEW_SOURCES, s.views_by_source, 'source')
export const refusalCounts = (s: ChallengeStats) => countsOf(REFUSAL_REASONS, s.refusals, 'reason')
export const shareCounts = (s: ChallengeStats) => countsOf(SHARE_CHANNELS, s.shares, 'channel')

/** A step's rate as a whole percentage, or a dash when nobody reached the step before. */
export function rate(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((100 * part) / whole)} %` : '—'
}

export async function fetchChallengeStats(): Promise<ChallengeStats[]> {
  return (await axios.get('/challenge-stats')).data?.challenges ?? []
}
