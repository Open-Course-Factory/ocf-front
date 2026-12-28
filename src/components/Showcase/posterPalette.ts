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

/** The colours a lab tag can take (LabTag.Color in ocf-core), each one of the poster colours. */
export const TAG_COLORS = ['green', 'blue', 'violet', 'teal', 'yellow', 'rose', 'magenta', 'navy'] as const
export type TagColor = typeof TAG_COLORS[number]

const TAG_PALETTES: Record<TagColor, PosterPalette> = {
  rose: POSTER_PALETTES[0],
  violet: POSTER_PALETTES[1],
  blue: POSTER_PALETTES[2],
  green: POSTER_PALETTES[3],
  yellow: POSTER_PALETTES[4],
  teal: POSTER_PALETTES[5],
  magenta: POSTER_PALETTES[6],
  navy: POSTER_PALETTES[7]
}

/** A tag colour's palette; undefined for a colour this front does not know. */
export const tagPalette = (color: string): PosterPalette | undefined =>
  (TAG_COLORS as readonly string[]).includes(color) ? TAG_PALETTES[color as TagColor] : undefined

/**
 * A lab's colours, the one rule for its poster, its row and its billboard: its
 * first tag's, else those its id gives it.
 */
export function labPalette(lab: { id: string, scenario?: { tags?: { color: string }[] } | null }): PosterPalette {
  return tagPalette(lab.scenario?.tags?.[0]?.color ?? '') ?? posterPalette(lab.id)
}
