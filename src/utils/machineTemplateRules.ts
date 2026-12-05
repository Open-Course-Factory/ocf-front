/**
 * The rules the template builder applies while the author types. ocf-core
 * validates the same rules on save (machine template hooks): change both.
 */
import type { DiskType, InstanceKind, TemplateDisk } from '../types/machineTemplate'

// The limits unlab uses for its extra disks.
export const MAX_DISKS = 4
export const MIN_DISK_GB = 1
export const MAX_DISK_GB = 64

// Incus attaches custom block volumes to VMs only.
export function blockDiskAllowed(kind: InstanceKind): boolean {
  return kind === 'vm'
}

export type DiskProblem = '' | 'name' | 'size' | 'path' | 'block_needs_vm'

export function diskProblem(disk: TemplateDisk, kind: InstanceKind): DiskProblem {
  if (!disk.name.trim()) return 'name'
  if (!Number.isInteger(disk.size_gb) || disk.size_gb < MIN_DISK_GB || disk.size_gb > MAX_DISK_GB) return 'size'
  if (disk.type === 'block' && !blockDiskAllowed(kind)) return 'block_needs_vm'
  if (disk.type === 'filesystem' && !disk.path?.trim()) return 'path'
  return ''
}

export function canAddDisk(disks: unknown[]): boolean {
  return disks.length < MAX_DISKS
}

export const DISK_TYPES: DiskType[] = ['block', 'filesystem']

/**
 * The smallest size a machine may run on: the largest of the minimums its
 * distribution and features ask for, the catalog's first size when none does.
 * Mirrors how a run picks its size at creation.
 */
export function smallestSizeKey(sizes: { key: string, sort_order: number }[], minimums: (string | undefined)[]): string {
  const ordered = [...sizes].sort((a, b) => a.sort_order - b.sort_order)
  const rank = (key: string) => ordered.findIndex(s => s.key.toUpperCase() === key.toUpperCase())
  const asked = minimums.filter((k): k is string => !!k)
  if (!asked.length) return ordered[0]?.key ?? ''
  const largest = asked.reduce((a, b) => (rank(b) > rank(a) ? b : a))
  return ordered[rank(largest)]?.key ?? largest
}

/**
 * The distributions offered for a kind. A catalog entry that does not say
 * which kinds it supports is offered for both, and ocf-core refuses a
 * mismatched pair on save.
 */
export function distributionsForKind<T extends { instance_kinds?: InstanceKind[] }>(list: T[], kind: InstanceKind): T[] {
  return list.filter(d => !d.instance_kinds || d.instance_kinds.includes(kind))
}

/** Where a template's runs can happen: its container or VM, and the browser when it is ready for it. */
export function templateRuntimes(template: { instance_kind: InstanceKind, browser_ready: boolean }): (InstanceKind | 'browser')[] {
  return template.browser_ready ? [template.instance_kind, 'browser'] : [template.instance_kind]
}
