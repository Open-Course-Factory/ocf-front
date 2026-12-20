/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A person's labs as one list: what ocf-core offers them (each lab with its
 * class, course and due date) joined with the runs they made of each, then laid
 * out by class and course. Pure functions: the page loads and acts.
 */
import { computed, type Ref } from 'vue'
import type { AvailableScenario, LabAssignment, MyScenarioSession } from '../services/domain/scenario'

export type LabStanding = 'todo' | 'going' | 'done'

export interface MyLab {
  id: string
  title: string
  /** What ocf-core offers; null for a lab that is no longer offered here. */
  scenario: AvailableScenario | null
  standing: LabStanding
  /** The run to show: the one to go back to, else the last completed one, else the last one. */
  run: MyScenarioSession | null
  earlier: MyScenarioSession[]
  bestGrade: number | null
}

export interface PlacedLab {
  lab: MyLab
  deadline?: string
}

export interface LabSection {
  key: string
  classId: string
  /** The class it belongs to; '' for the organization's own labs and for the other sections. */
  className: string
  course: string
  kind: 'class' | 'open' | 'admin' | 'past'
  labs: PlacedLab[]
}

/**
 * The language a lab starts in: the one chosen, else the interface's when the
 * lab offers it, else the lab's own, which comes first. The backend decides
 * which languages are complete enough to launch.
 */
export function labLocale(scenario: AvailableScenario | null, uiLocale: string, chosen = ''): string {
  const offered: string[] = scenario?.available_locales ?? []
  if (offered.includes(chosen)) return chosen
  return offered.includes(uiLocale) ? uiLocale : offered[0] ?? ''
}

/** A lab's title and description in the language it would start in. */
export function labText(lab: MyLab, locale: string): { title: string, description: string } {
  const text: { title?: string, description?: string } = lab.scenario?.localised_text?.[locale] ?? {}
  return { title: text.title || lab.title, description: text.description || lab.scenario?.description || '' }
}

/**
 * The person already handed this exam in: nothing more to start. ocf-core says it
 * on the lab offered, and on the run for a lab no longer offered here.
 */
export const examHandedIn = (lab: MyLab) => lab.scenario?.exam_locked === true || lab.run?.exam_locked === true

export const publishedGrade = (run: MyScenarioSession) => (run.grade_withheld ? null : run.grade ?? null)

// The availability answer reports the run under way by the rule the launch
// applies, in the request that made this list. The list of runs is a second
// read of the same fact and may be older: a stale one offered Launch for a lab
// already running, and the launch then failed.
function runUnderWay(scenario: AvailableScenario | null, runs: MyScenarioSession[]): MyScenarioSession | null {
  if (scenario?.block_reason !== 'session_exists' || !scenario.active_session_id) return runs.find(run => run.resumable) ?? null
  return {
    ...(runs.find(run => run.id === scenario.active_session_id) ?? { scenario_id: scenario.id, scenario_title: scenario.title, started_at: '' }),
    id: scenario.active_session_id,
    terminal_session_id: scenario.active_terminal_session_id,
    status: 'active',
    resumable: true,
    resume_mode: scenario.active_session_resume_mode
  } as MyScenarioSession
}

function labOf(scenario: AvailableScenario | null, runs: MyScenarioSession[]): MyLab {
  const underWay = runUnderWay(scenario, runs)
  const completed = runs.find(run => run.status === 'completed')
  const run = underWay ?? completed ?? runs[0] ?? null
  const grades = runs.map(publishedGrade).filter(grade => grade !== null)
  return {
    id: scenario?.id ?? runs[0].scenario_id,
    title: scenario?.title ?? runs[0].scenario_title,
    scenario,
    standing: underWay ? 'going' : completed || scenario?.exam_locked ? 'done' : 'todo',
    run,
    earlier: runs.filter(other => other.id !== run?.id),
    bestGrade: grades.length ? Math.max(...grades) : null
  }
}

/** The classes that bring a lab; the organization's own assignment counts only without one. */
function placesOf(scenario: AvailableScenario): LabAssignment[] {
  const places = scenario.assignments ?? []
  const inClasses = places.filter(place => place.group_id)
  return inClasses.length ? inClasses : places.slice(0, 1)
}

const byDeadlineThenTitle = (a: PlacedLab, b: PlacedLab) =>
  (Date.parse(a.deadline ?? '') || Infinity) - (Date.parse(b.deadline ?? '') || Infinity) || a.lab.title.localeCompare(b.lab.title)
const namedFirst = (a: string, b: string) => Number(!a) - Number(!b) || a.localeCompare(b)

export function useMyLabs(scenarios: Ref<AvailableScenario[]>, runs: Ref<MyScenarioSession[]>) {
  const runsByLab = computed(() => {
    const byLab = new Map<string, MyScenarioSession[]>()
    // An author's trial counts while it runs, not as an attempt at the lab.
    for (const run of runs.value.filter(made => !made.is_preview || made.resumable)) byLab.set(run.scenario_id, [...(byLab.get(run.scenario_id) ?? []), run])
    return byLab
  })

  const offered = computed(() => scenarios.value.map(scenario => labOf(scenario, runsByLab.value.get(scenario.id) ?? [])))
  const past = computed(() => {
    const offeredIds = new Set(scenarios.value.map(scenario => scenario.id))
    return [...runsByLab.value].filter(([id]) => !offeredIds.has(id)).map(([, made]) => labOf(null, made))
  })
  const labs = computed(() => [...offered.value, ...past.value])

  /** The lab to go back to first: the one started last. */
  const current = computed(() => labs.value
    .filter(lab => lab.standing === 'going')
    .sort((a, b) => (b.run?.started_at ?? '').localeCompare(a.run?.started_at ?? ''))[0] ?? null)

  const sections = computed<LabSection[]>(() => {
    const classSections = new Map<string, LabSection>()
    for (const lab of offered.value) {
      for (const place of placesOf(lab.scenario!)) {
        const key = `${place.group_id ?? ''}/${place.course_name}`
        const section = classSections.get(key) ?? { key, classId: place.group_id ?? '', className: place.group_name ?? '', course: place.course_name, kind: 'class' as const, labs: [] }
        section.labs.push({ lab, deadline: place.deadline })
        classSections.set(key, section)
      }
    }
    const inClasses = [...classSections.values()].sort((a, b) => namedFirst(a.className, b.className) || namedFirst(a.course, b.course))
    for (const section of inClasses) section.labs.sort(byDeadlineThenTitle)

    const unplaced = offered.value.filter(lab => !lab.scenario!.assignments?.length)
    const rest = (kind: 'open' | 'admin' | 'past', found: MyLab[]): LabSection =>
      ({ key: kind, classId: '', className: '', course: '', kind, labs: found.map(lab => ({ lab })) })
    return [
      ...inClasses,
      rest('open', unplaced.filter(lab => !lab.scenario!.admin_only)),
      rest('admin', unplaced.filter(lab => lab.scenario!.admin_only)),
      rest('past', past.value)
    ].filter(section => section.labs.length > 0)
  })

  /** The course of the lab to go back to, '' when it has none. */
  const currentCourse = computed(() => sections.value.find(section => section.course && section.labs.some(({ lab }) => lab.id === current.value?.id))?.course ?? '')

  /** Class names are worth a heading only when there are several. */
  const severalClasses = computed(() => new Set(sections.value.filter(section => section.kind === 'class').map(section => section.classId)).size > 1)

  return { labs, current, currentCourse, sections, severalClasses }
}
