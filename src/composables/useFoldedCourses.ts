/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Which courses of a class the reader folded, kept in this browser.
 */
import { ref } from 'vue'

function readFolded(key: string): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(stored) ? stored.filter(name => typeof name === 'string') : []
  } catch {
    return []
  }
}

export function useFoldedCourses(groupId: string) {
  const key = `labinux-folded-courses-${groupId}`
  const folded = ref(readFolded(key))

  const isFolded = (course: string) => folded.value.includes(course)

  function toggleFold(course: string) {
    folded.value = isFolded(course) ? folded.value.filter(name => name !== course) : [...folded.value, course]
    try {
      localStorage.setItem(key, JSON.stringify(folded.value))
    } catch {
      /* Storage refused: the choice still holds for this visit. */
    }
  }

  return { isFolded, toggleFold }
}
