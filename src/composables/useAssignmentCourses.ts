/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The courses of a class: its labs that the trainer filed under the same name.
 * One grouping for the page that prepares the labs and the one that reads their
 * results.
 */
import { computed, type Ref } from 'vue'
import type { ScenarioAssignment } from '../types/groupScenarios'

export const courseOf = (assignment: ScenarioAssignment) => assignment.course_name ?? ''

export function useAssignmentCourses(assignments: Ref<ScenarioAssignment[]>) {
  const courseNames = computed(() =>
    [...new Set(assignments.value.map(courseOf))].filter(Boolean).sort((a, b) => a.localeCompare(b))
  )
  /** In alphabetical order, the labs in no course last. */
  const courses = computed(() => [...courseNames.value, '']
    .map(name => ({ name, labs: assignments.value.filter(assignment => courseOf(assignment) === name) }))
    .filter(course => course.labs.length > 0)
  )
  return { courseNames, courses }
}
