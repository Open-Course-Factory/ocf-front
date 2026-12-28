/**
 * What a lab settings save sends, in the three lab editor modes: the template
 * switch off (as before templates), on for an author of templates (the
 * picker), and on for a teacher without the plan verdict (the old form).
 */
import { describe, it, expect } from 'vitest'
import { SCENARIO_FIELDS, scenarioPayload, scenarioSettingsFrom } from '../../src/utils/scenarioSettings'
import { LAB_MACHINE_FIELDS } from '../../src/utils/machineTemplateDraft'

const lab = {
  id: 'lab-1', name: 'routing', title: 'Static routing', difficulty: 'beginner', setup_script: 'apt-get install -y frr',
  instance_type: 'S', hostname: 'r1', os_type: 'deb', machine: 'incus', machine_template_id: 'tpl-1'
}

function editing(changes: Record<string, unknown> = {}) {
  return { ...scenarioSettingsFrom(lab), ...changes }
}

describe('scenarioPayload', () => {
  it('opens with the keys of the lab\'s tags in order, none when it has none, and saves the ones chosen in order', () => {
    expect(scenarioSettingsFrom(lab).tag_keys).toEqual([])
    expect(scenarioSettingsFrom({ ...lab, tags: [{ key: 'network', name: 'Réseau', color: 'violet' }, { key: 'linux', name: 'Linux', color: 'green' }] }).tag_keys).toEqual(['network', 'linux'])
    for (const mode of [{ templatesOn: true, canAuthorTemplates: true }, { templatesOn: false, canAuthorTemplates: false }]) {
      expect(scenarioPayload(editing({ tag_keys: ['security', 'network'] }), lab, mode).tag_keys).toEqual(['security', 'network'])
    }
  })

  it('sends whether learners may rewire the lab only when the author changed it', () => {
    const modes = [{ templatesOn: true, canAuthorTemplates: true }, { templatesOn: false, canAuthorTemplates: false }]
    for (const mode of modes) {
      expect(scenarioPayload(editing({ title: 'New title' }), lab, mode)).not.toHaveProperty('allow_rewiring')
      expect(scenarioPayload(editing({ allow_rewiring: true }), lab, mode).allow_rewiring).toBe(true)
      const rewirable = { ...lab, allow_rewiring: true }
      const off = { ...scenarioSettingsFrom(rewirable), allow_rewiring: false }
      expect(scenarioPayload(off, rewirable, mode).allow_rewiring).toBe(false)
    }
  })

  it('sends whether the lab needs its desktop only when the author changed it: ocf-core refuses it for a lab without one', () => {
    const needing = { ...lab, needs_desktop: true }
    for (const mode of [{ templatesOn: true, canAuthorTemplates: true }, { templatesOn: false, canAuthorTemplates: false }]) {
      expect(scenarioPayload({ ...scenarioSettingsFrom(needing), title: 'New title' }, needing, mode)).not.toHaveProperty('needs_desktop')
      expect(scenarioPayload(editing({ needs_desktop: true }), lab, mode).needs_desktop).toBe(true)
      expect(scenarioPayload({ ...scenarioSettingsFrom(needing), needs_desktop: false }, needing, mode).needs_desktop).toBe(false)
    }
  })

  it('sends every field with the template switch off, as before templates', () => {
    const payload = scenarioPayload(editing({ title: 'New title' }), lab, { templatesOn: false, canAuthorTemplates: false })
    expect(Object.keys(payload)).toEqual([...SCENARIO_FIELDS])
    expect(payload).not.toHaveProperty('machine_template_id')
  })

  it('sends no machine field for a template author, and the template only when it changed', () => {
    const unchanged = scenarioPayload(editing({ title: 'New title' }), lab, { templatesOn: true, canAuthorTemplates: true })
    for (const field of LAB_MACHINE_FIELDS) expect(unchanged).not.toHaveProperty(field)
    expect(unchanged).not.toHaveProperty('machine_template_id')
    expect(unchanged.title).toBe('New title')

    const repointed = scenarioPayload(editing({ machine_template_id: 'tpl-2' }), lab, { templatesOn: true, canAuthorTemplates: true })
    expect(repointed.machine_template_id).toBe('tpl-2')
  })

  it('sends only the machine fields a teacher without the verdict changed', () => {
    const titleOnly = scenarioPayload(editing({ title: 'New title' }), lab, { templatesOn: true, canAuthorTemplates: false })
    for (const field of LAB_MACHINE_FIELDS) expect(titleOnly).not.toHaveProperty(field)

    const hostname = scenarioPayload(editing({ hostname: 'r2' }), lab, { templatesOn: true, canAuthorTemplates: false })
    expect(hostname.hostname).toBe('r2')
    expect(hostname).not.toHaveProperty('setup_script')
    expect(hostname).not.toHaveProperty('machine_template_id')
  })

  it('sends everything for a new lab', () => {
    const payload = scenarioPayload({ ...editing(), isNew: true }, null, { templatesOn: true, canAuthorTemplates: true })
    expect(Object.keys(payload)).toEqual([...SCENARIO_FIELDS])
  })
})
