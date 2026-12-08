/**
 * The labs of the challenges. A lab's kind (ocf-core's Scenario.kind,
 * 'course' or 'challenge') says what it is for; the challenge rows say which
 * challenge and level play it.
 */
import type { ChallengeLevel } from './publicChallengeService'
import { hasExpertLevel, type ScheduledChallenge } from './challengeSchedule'

export type LabKind = 'course' | 'challenge'

export interface LabChoice {
  id: string
  title?: string
  name?: string
  kind?: LabKind
}

/**
 * The labs a challenge's form offers: the challenge labs (ocf-core refuses
 * any other), plus keepIds, the ones challenges already play, so an existing
 * row never shows an empty choice.
 */
export function challengeLabOptions(labs: LabChoice[], keepIds: Iterable<string>): { value: string; text: string }[] {
  const keep = new Set(keepIds)
  return labs
    .filter(lab => lab.kind === 'challenge' || keep.has(lab.id))
    .map(lab => ({ value: lab.id, text: lab.title || lab.name || lab.id }))
}

export interface ChallengeLabUse {
  number: number
  level: ChallengeLevel
}

/** For each lab, the challenges that play it and at which level, newest challenge first. */
export function challengeLabUses(
  challenges: Pick<ScheduledChallenge, 'number' | 'scenario_id' | 'expert_scenario_id'>[]
): Map<string, ChallengeLabUse[]> {
  const uses = new Map<string, ChallengeLabUse[]>()
  const add = (labId: string, use: ChallengeLabUse) => uses.set(labId, [...(uses.get(labId) ?? []), use])
  for (const challenge of [...challenges].sort((a, b) => b.number - a.number)) {
    if (challenge.scenario_id) add(challenge.scenario_id, { number: challenge.number, level: 'discovery' })
    if (hasExpertLevel(challenge) && challenge.expert_scenario_id) add(challenge.expert_scenario_id, { number: challenge.number, level: 'expert' })
  }
  return uses
}
