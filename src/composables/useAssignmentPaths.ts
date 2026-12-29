/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A class's labs under their learning paths: one grouping for the page that
 * prepares the labs and the one that reads their results. ocf-core places
 * each lab in its path (dto.PathPlace); the labs given on their own come last.
 */
import { computed, type Ref } from 'vue'
import type { ScenarioAssignment } from '../types/groupScenarios'

export interface PathSection {
  /** The path's id; '' for the labs given on their own. */
  key: string
  title: string
  labs: ScenarioAssignment[]
}

/**
 * The one answer to "is this lab still on its learning path": it has a place
 * on it (ocf-core's path_position, 0 once the path no longer holds it) and was
 * not taken off. The class page, Bilan and the completion table count by it.
 */
export const isOnPath = (lab: { learning_path_id?: string, path_position?: number, removed_from_path?: boolean }) =>
  !!lab.learning_path_id && !!lab.path_position && !lab.removed_from_path

// A lab its path no longer holds has place 0: it goes after the others.
const placeOf = (assignment: ScenarioAssignment) => assignment.path_position || Infinity

export function pathSections(assignments: ScenarioAssignment[]): PathSection[] {
  const byPath = new Map<string, PathSection>()
  for (const assignment of assignments) {
    const key = assignment.learning_path_id ?? ''
    const section = byPath.get(key) ?? { key, title: assignment.learning_path_title ?? '', labs: [] }
    section.labs.push(assignment)
    byPath.set(key, section)
  }
  const paths = [...byPath.values()].filter(section => section.key).sort((a, b) => a.title.localeCompare(b.title))
  for (const path of paths) path.labs.sort((a, b) => placeOf(a) - placeOf(b))
  const alone = byPath.get('')
  return alone ? [...paths, alone] : paths
}

export function useAssignmentPaths(assignments: Ref<ScenarioAssignment[]>) {
  const sections = computed(() => pathSections(assignments.value))
  const hasPaths = computed(() => sections.value.some(section => section.key))
  return { sections, hasPaths }
}
