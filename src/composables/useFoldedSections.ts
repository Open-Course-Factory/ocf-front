/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Which sections the reader folded on a page (a class's learning paths, their
 * own labs), kept in this browser.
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

export function useFoldedSections(page: string) {
  // The key predates learning paths: kept, so what readers folded stays folded.
  const key = `labinux-folded-courses-${page}`
  const folded = ref(readFolded(key))

  const isFolded = (section: string) => folded.value.includes(section)

  function toggleFold(section: string) {
    folded.value = isFolded(section) ? folded.value.filter(name => name !== section) : [...folded.value, section]
    try {
      localStorage.setItem(key, JSON.stringify(folded.value))
    } catch {
      /* Storage refused: the choice still holds for this visit. */
    }
  }

  return { isFolded, toggleFold }
}
