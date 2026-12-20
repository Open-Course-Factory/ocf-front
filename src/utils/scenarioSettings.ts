/**
 * The lab settings modal's fields: what it opens with, and what a save sends.
 */
import { LAB_MACHINE_FIELDS } from './machineTemplateDraft'

// The fields the scenario modal edits. The save sends this explicit list rather
// than the whole object, so a field added to the modal and not here is edited,
// looks saved, and is silently dropped.
export const SCENARIO_FIELDS = [
  'name', 'title', 'difficulty', 'tag_keys', 'estimated_time_minutes', 'description', 'intro_text', 'finish_text',
  'objectives', 'prerequisites', 'setup_script', 'instance_type', 'hostname', 'os_type', 'source_type',
  'flags_enabled', 'crash_traps', 'port_exposure_allowed', 'machine', 'machine_display', 'machine_apps', 'machine_boot', 'machine_network', 'is_public', 'default_locale', 'locales', 'kind'
] as const

/** A lab as the settings modal edits it. */
export function scenarioSettingsFrom(scenario: Record<string, any>): Record<string, any> {
  return {
    ...Object.fromEntries(SCENARIO_FIELDS.map(field => [field, scenario[field] ?? ''])),
    difficulty: scenario.difficulty || 'beginner',
    // A lab brings its tags; a save sends their keys, in order (the first gives its colours).
    tag_keys: (scenario.tags ?? []).map((tag: { key: string }) => tag.key),
    estimated_time_minutes: scenario.estimated_time_minutes || 0,
    instance_type: scenario.instance_type || 'S',
    flags_enabled: !!scenario.flags_enabled,
    crash_traps: !!scenario.crash_traps,
    port_exposure_allowed: !!scenario.port_exposure_allowed,
    allow_rewiring: !!scenario.allow_rewiring,
    needs_desktop: !!scenario.needs_desktop,
    machine: scenario.machine || 'incus',
    machine_network: !!scenario.machine_network,
    kind: scenario.kind || 'course',
    is_public: !!scenario.is_public,
    entityId: scenario.id,
    organization_id: scenario.organization_id || null,
    machine_template_id: scenario.machine_template_id || '',
    isNew: false
  }
}

/**
 * What a settings save sends. With the template switch off, and for a new lab
 * (ocf-core builds its own template from the defaults), every field, as before
 * templates. With it on, the machine is the template's: an author of
 * templates sends none of its fields, and the template only when another was
 * picked; anyone else edits the old form and sends only the machine fields
 * they changed, so a title edit on a lab whose template is shared or frozen
 * is not refused.
 */
export function scenarioPayload(
  editing: Record<string, any>,
  original: Record<string, any> | null,
  mode: { templatesOn: boolean, canAuthorTemplates: boolean }
): Record<string, any> {
  const all: Record<string, any> = Object.fromEntries(SCENARIO_FIELDS.map(field => [field, editing[field]]))
  // Whether learners may cut and plug back a lab run's cables goes only when
  // changed: the box shows only with multi-machine labs on, so a save without
  // it never resets the lab's setting.
  if (!!editing.allow_rewiring !== !!original?.allow_rewiring) all.allow_rewiring = !!editing.allow_rewiring
  // The same of its desktop: ocf-core refuses the field, sent unchanged, on a
  // lab whose template lost its desktop since.
  if (!!editing.needs_desktop !== !!original?.needs_desktop) all.needs_desktop = !!editing.needs_desktop
  if (!mode.templatesOn || editing.isNew || !original) return all

  const before = scenarioSettingsFrom(original)
  const changed = (field: string) => editing[field] !== before[field]
  const payload = Object.fromEntries(Object.entries(all).filter(([field]) =>
    !LAB_MACHINE_FIELDS.includes(field) || (!mode.canAuthorTemplates && changed(field))))
  if (mode.canAuthorTemplates && editing.machine_template_id && changed('machine_template_id')) {
    payload.machine_template_id = editing.machine_template_id
  }
  return payload
}
