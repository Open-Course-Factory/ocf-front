/**
 * The rules the template builder applies while the author types. ocf-core
 * validates the same rules on save (machine template hooks): change both.
 */
import type { Component } from 'vue'
import { HardDrive, Monitor, Network, Route, Server, Shield } from 'lucide-vue-next'
import type { InstanceKind, TemplateDisk } from '../types/machineTemplate'
import { featureList } from './featureList'

// ocf-core's column sizes and patterns (models/machineTemplateShape.go,
// ValidateScenarioHostname).
export const MAX_NAME_LENGTH = 255
export const MAX_TITLE_LENGTH = 500
const HOSTNAME_PATTERN = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
const DISK_NAME_PATTERN = /^[a-z0-9][a-z0-9-]{0,31}$/

/** A hostname the template may set: a DNS label. None keeps the image's. */
export function hostnameAllowed(hostname: string | undefined): boolean {
  return !hostname || HOSTNAME_PATTERN.test(hostname)
}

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
  if (!DISK_NAME_PATTERN.test(disk.name)) return 'name'
  if (!Number.isInteger(disk.size_gb) || disk.size_gb < MIN_DISK_GB || disk.size_gb > MAX_DISK_GB) return 'size'
  if (disk.type === 'block' && !blockDiskAllowed(kind)) return 'block_needs_vm'
  if (disk.type === 'filesystem' && !disk.path?.trim()) return 'path'
  return ''
}

export function canAddDisk(disks: unknown[]): boolean {
  return disks.length < MAX_DISKS
}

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

/** A distribution under its catalog name ("Debian Trixie"), its key while the catalog is unread. */
export function distributionLabel(list: { name: string, description?: string }[], name: string | undefined): string {
  if (!name) return ''
  return list.find(d => d.name === name)?.description || name
}

/** Where a template's runs can happen: its container or VM, and the browser when ocf-core says it can run there. */
export function templateRuntimes(template: { instance_kind: InstanceKind } & BrowserRunnable): (InstanceKind | 'browser')[] {
  return browserRefusalOf(template) === '' ? [template.instance_kind, 'browser'] : [template.instance_kind]
}

/**
 * The size a template's runs get: the smallest its distribution and required
 * features allow. Unknown while the catalog is unreadable: '' then.
 */
export function templateSizeKey(
  template: { required_features?: string },
  sizes: { key: string, sort_order: number }[],
  distribution: { min_size_key?: string } | undefined,
  features: { key: string, min_size_key?: string }[]
): string {
  if (!sizes.length) return ''
  const required = featureList(template.required_features)
  return smallestSizeKey(sizes, [
    distribution?.min_size_key,
    ...features.filter(f => required.includes(f.key)).map(f => f.min_size_key)
  ])
}

/**
 * Whether the author may edit a template: ocf-core says so (can_manage, its
 * CanAuthorMachineTemplates in the template's organization), and it is not a
 * frozen version. Absent reads as no.
 */
export function canEditTemplate(template: { can_manage?: boolean, frozen_at?: string | null }): boolean {
  return !template.frozen_at && template.can_manage === true
}

type BrowserRunnable = { browser_ready: boolean, browser_refusal?: string }

/**
 * Why a template's machine cannot run in the learner's browser, as ocf-core
 * says (browser_refusal, its LabNetwork.RefusedBy): 'browser_image',
 * 'browser_vm_or_disks', '' when it can.
 */
export function browserRefusalOf(template: BrowserRunnable): string {
  // ponytail: browser_ready only for an older ocf-core that sends no browser_refusal; drop it once every core sends it.
  if (template.browser_refusal === undefined) return template.browser_ready ? '' : 'not_browser_ready'
  return template.browser_refusal
}

/**
 * A template that cannot run where the lab does: in the learner's browser,
 * always (local) or when their plan says so (by_account).
 */
export function cannotRunInBrowser(template: BrowserRunnable | undefined, labMachine: string): boolean {
  return labMachine !== 'incus' && !!template && browserRefusalOf(template) !== ''
}

/**
 * The templates a lab may move to: its organization's or a public one, live
 * (not frozen) and not another lab's own. ocf-core refuses the rest on save
 * (its rule for where a lab moves to). The lab's current template stays
 * listed whatever it is, so the picker always shows what the lab runs on.
 * A desktop template is offered only while the platform shows desktops
 * (desktopOn), as ocf-core starts one (StartableMachineTemplates).
 */
export function templatesForLab<T extends { id?: string, organization_id?: string | null, is_public?: boolean, frozen_at?: string | null, lab_owned?: boolean, machine_display?: string }>(
  templates: T[],
  labOrganizationId: string | null | undefined,
  currentId: string,
  desktopOn: boolean
): T[] {
  return templates.filter(t => t.id === currentId || (
    !t.frozen_at && !t.lab_owned && (desktopOn || t.machine_display !== 'desktop') && (t.is_public || (!!labOrganizationId && t.organization_id === labOrganizationId))
  ))
}

const TEMPLATE_KIND_ICONS: Record<string, Component> = {
  server: Server,
  client: Monitor,
  router: Route,
  switch: Network,
  storage: HardDrive,
  firewall: Shield
}

/** The icon of a template's kind, on its card; a kind without one is a server. */
export function templateKindIcon(kind: string | undefined): Component {
  return TEMPLATE_KIND_ICONS[kind ?? ''] ?? Server
}
