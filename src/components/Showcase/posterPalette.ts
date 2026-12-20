/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */

/** A poster's colours: its ground, the motif drawn on it, its title. */
export interface PosterPalette { bg: string; motif: string; fg: string }

// The design boards' poster colours. A challenge or a lab always gets the same one.
const POSTER_PALETTES: PosterPalette[] = [
  { bg: '#e11d48', motif: '#fb7185', fg: '#ffffff' },
  { bg: '#7c3aed', motif: '#a78bfa', fg: '#ffffff' },
  { bg: '#2563eb', motif: '#60a5fa', fg: '#ffffff' },
  { bg: '#047857', motif: '#10b981', fg: '#ffffff' },
  { bg: '#fde68a', motif: '#f59e0b', fg: '#0f172a' },
  { bg: '#0f766e', motif: '#14b8a6', fg: '#ffffff' },
  { bg: '#9d174d', motif: '#ec4899', fg: '#ffffff' },
  { bg: '#1e40af', motif: '#3b82f6', fg: '#ffffff' }
]

/** A challenge's number, or a lab's id turned into one by summing its characters. */
const seedNumber = (seed: number | string) =>
  typeof seed === 'number' ? Math.trunc(seed) : [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0)

/** The poster colours of a challenge by its number, or of a lab by its id. */
export function posterPalette(seed: number | string): PosterPalette {
  const n = POSTER_PALETTES.length
  return POSTER_PALETTES[((seedNumber(seed) % n) + n) % n]
}

/** The subjects a lab can be filed under (Scenario.Subject in ocf-core); '' is none. */
export const LAB_SUBJECTS = ['linux', 'sysadmin', 'network', 'containers', 'programming', 'security'] as const
export type LabSubject = typeof LAB_SUBJECTS[number]

// Taken from the poster colours, so a subject looks like the rest; neighbours differ.
const SUBJECT_PALETTES: Record<LabSubject, PosterPalette> = {
  linux: POSTER_PALETTES[3],
  sysadmin: POSTER_PALETTES[2],
  network: POSTER_PALETTES[1],
  containers: POSTER_PALETTES[5],
  programming: POSTER_PALETTES[4],
  security: POSTER_PALETTES[0]
}

/**
 * A lab's colours, the one rule for its poster, its row and its billboard: its
 * subject's, else those its id gives it.
 */
export function labPalette(lab: { id: string, scenario?: { subject?: string } | null }): PosterPalette {
  const subject = lab.scenario?.subject
  return (LAB_SUBJECTS as readonly string[]).includes(subject ?? '') ? SUBJECT_PALETTES[subject as LabSubject] : posterPalette(lab.id)
}
