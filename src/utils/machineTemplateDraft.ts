/**
 * The template the editor works on, and what a save sends of it.
 */
import type { InstanceKind, MachineTemplate } from '../types/machineTemplate'
import { MAX_NAME_LENGTH, MAX_TITLE_LENGTH, diskProblem, distributionsForKind, hostnameAllowed } from './machineTemplateRules'

// What the editor edits. A save sends this list rather than the whole object,
// so ownership, freezing and ids stay ocf-core's.
export const EDITABLE_TEMPLATE_FIELDS = [
  'name', 'title', 'description', 'category_id', 'kind', 'instance_kind', 'browser_ready', 'ports', 'disks',
  'instance_type', 'compatible_instance_types', 'os_type', 'hostname', 'shell_prompt',
  'required_features', 'setup_script', 'machine_display', 'machine_apps', 'machine_boot', 'prebuild'
] as const

// The lab fields a machine template took over, as the lab settings modal names
// them: ocf-core's models.MachineTemplateColumns, minus those the modal never edits.
export const LAB_MACHINE_FIELDS: readonly string[] = [
  'setup_script', 'instance_type', 'hostname', 'os_type', 'machine_display', 'machine_apps', 'machine_boot'
]

export function newTemplateDraft(): MachineTemplate {
  return {
    name: '',
    title: '',
    description: '',
    category_id: null,
    kind: 'server',
    instance_kind: 'container',
    browser_ready: false,
    ports: [],
    disks: [],
    instance_type: '',
    compatible_instance_types: [],
    os_type: 'deb',
    hostname: '',
    shell_prompt: '',
    required_features: '',
    setup_script: '',
    machine_display: 'terminal',
    machine_apps: '',
    machine_boot: '',
    prebuild: false
  }
}

/** A template as the editor holds it: every editable field set, lists copied. */
export function draftFrom(template: MachineTemplate): MachineTemplate {
  // ocf-core answers with the category, and takes its id.
  const draft: MachineTemplate = { ...newTemplateDraft(), ...template, category_id: template.category?.id ?? template.category_id ?? null }
  return {
    ...draft,
    ports: (draft.ports ?? []).map(p => ({ ...p })),
    disks: (draft.disks ?? []).map(d => ({ ...d })),
    compatible_instance_types: (draft.compatible_instance_types ?? []).map(c => ({ ...c }))
  }
}

/** A new template with another one's recipe, for "Copy and edit". */
export function copyDraft(source: MachineTemplate, title: string): MachineTemplate {
  const copy = draftFrom(templatePayload(source) as MachineTemplate)
  return { ...copy, title, name: source.name ? `${source.name}-copy` : '' }
}

export function templatePayload(draft: Partial<MachineTemplate>): Partial<MachineTemplate> {
  return Object.fromEntries(
    EDITABLE_TEMPLATE_FIELDS.filter(field => draft[field] !== undefined).map(field => [field, draft[field]])
  ) as Partial<MachineTemplate>
}

export type DraftMissing = '' | 'name' | 'title' | 'distribution' | 'hostname' | 'disk'

/** What a draft still needs before it can be saved, the first thing first; '' when nothing. */
export function draftMissing(draft: MachineTemplate, distributions: { name: string, instance_kinds?: InstanceKind[] }[] = []): DraftMissing {
  const distribution = draft.compatible_instance_types?.[0]?.instance_type
  // A switch from container to VM keeps the distribution, which a VM may not
  // run: the catalog, once known, has the last word.
  const offered = !distributions.length || distributionsForKind(distributions, draft.instance_kind).some(d => d.name === distribution)
  if (!draft.name.trim() || draft.name.length > MAX_NAME_LENGTH) return 'name'
  if (!draft.title.trim() || draft.title.length > MAX_TITLE_LENGTH) return 'title'
  if (!distribution || !offered) return 'distribution'
  if (!hostnameAllowed(draft.hostname)) return 'hostname'
  if (draft.disks.some(disk => diskProblem(disk, draft.instance_kind))) return 'disk'
  return ''
}

export function draftIsComplete(draft: MachineTemplate, distributions: { name: string, instance_kinds?: InstanceKind[] }[] = []): boolean {
  return !draftMissing(draft, distributions)
}
