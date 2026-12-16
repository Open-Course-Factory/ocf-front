import { describe, it, expect } from 'vitest'
import { blockDiskAllowed, diskProblem, canAddDisk, smallestSizeKey, distributionsForKind, templateRuntimes, templateSizeKey, canEditTemplate, templatesForLab, cannotRunInBrowser, browserRefusalOf } from '../../src/utils/machineTemplateRules'

const sizes = [
  { key: 'XS', sort_order: 0 },
  { key: 'S', sort_order: 1 },
  { key: 'M', sort_order: 2 },
  { key: 'L', sort_order: 3 }
]

describe('machine template rules', () => {
  it('allows block disks on a VM only', () => {
    expect(blockDiskAllowed('vm')).toBe(true)
    expect(blockDiskAllowed('container')).toBe(false)
  })

  it('names what is wrong with a disk, nothing when it is valid', () => {
    expect(diskProblem({ name: 'data', size_gb: 10, type: 'filesystem', path: '/srv/data' }, 'container')).toBe('')
    expect(diskProblem({ name: '', size_gb: 10, type: 'block' }, 'vm')).toBe('name')
    expect(diskProblem({ name: 'd', size_gb: 0, type: 'block' }, 'vm')).toBe('size')
    expect(diskProblem({ name: 'd', size_gb: 65, type: 'block' }, 'vm')).toBe('size')
    expect(diskProblem({ name: 'd', size_gb: 4, type: 'filesystem', path: '' }, 'vm')).toBe('path')
    expect(diskProblem({ name: 'd', size_gb: 4, type: 'block' }, 'container')).toBe('block_needs_vm')
    expect(diskProblem({ name: 'Data Disk', size_gb: 4, type: 'block' }, 'vm')).toBe('name')
  })

  it('stops at four disks', () => {
    expect(canAddDisk([])).toBe(true)
    expect(canAddDisk(new Array(3).fill({}))).toBe(true)
    expect(canAddDisk(new Array(4).fill({}))).toBe(false)
  })

  it('picks the largest of the minimum sizes, the catalog first size when none is set', () => {
    expect(smallestSizeKey(sizes, [])).toBe('XS')
    expect(smallestSizeKey(sizes, [undefined, 's'])).toBe('S')
    expect(smallestSizeKey(sizes, ['M', 'S'])).toBe('M')
    expect(smallestSizeKey([], ['M'])).toBe('M')
    expect(smallestSizeKey([], [])).toBe('')
  })

  it('keeps distributions that support the kind, and every one that says nothing', () => {
    const list = [
      { name: 'debian', instance_kinds: ['container', 'vm'] },
      { name: 'opnsense', instance_kinds: ['vm'] },
      { name: 'alpine' }
    ] as any[]
    expect(distributionsForKind(list, 'container').map(d => d.name)).toEqual(['debian', 'alpine'])
    expect(distributionsForKind(list, 'vm').map(d => d.name)).toEqual(['debian', 'opnsense', 'alpine'])
  })
  it('runs where its kind says, and in the browser when it is ready for it', () => {
    expect(templateRuntimes({ instance_kind: 'vm', browser_ready: false })).toEqual(['vm'])
    expect(templateRuntimes({ instance_kind: 'container', browser_ready: true })).toEqual(['container', 'browser'])
    // ocf-core's refusal wins over the author's box.
    expect(templateRuntimes({ instance_kind: 'container', browser_ready: true, browser_refusal: 'browser_image' })).toEqual(['container'])
    expect(templateRuntimes({ instance_kind: 'container', browser_ready: false, browser_refusal: '' })).toEqual(['container', 'browser'])
  })
  it('sizes a template by its distribution and required features, and says nothing without a catalog', () => {
    const features = [{ key: 'network', min_size_key: 'M' }, { key: 'docker', min_size_key: 'L' }]
    expect(templateSizeKey({ required_features: '["network"]' }, sizes, { min_size_key: 'S' }, features)).toBe('M')
    expect(templateSizeKey({ required_features: '' }, sizes, undefined, features)).toBe('XS')
    expect(templateSizeKey({ required_features: '["docker"]' }, [], undefined, features)).toBe('')
  })
  it('lets an author edit a template only when ocf-core says so and it is not frozen', () => {
    expect(canEditTemplate({ can_manage: true })).toBe(true)
    expect(canEditTemplate({ can_manage: true, frozen_at: '2026-12-01T00:00:00Z' })).toBe(false)
    expect(canEditTemplate({ can_manage: false })).toBe(false)
    expect(canEditTemplate({})).toBe(false)
  })
  it('offers a lab its organization\'s and the public templates, never frozen ones nor other labs\' own, and keeps its current one', () => {
    const list = [
      { id: 'own-org', organization_id: 'org-1' },
      { id: 'public', organization_id: null, is_public: true },
      { id: 'other-org', organization_id: 'org-2' },
      { id: 'frozen', organization_id: 'org-1', frozen_at: '2026-12-01T00:00:00Z' },
      { id: 'other-lab', organization_id: 'org-1', lab_owned: true },
      { id: 'current', organization_id: 'org-1', lab_owned: true, frozen_at: '2026-12-01T00:00:00Z' }
    ]
    expect(templatesForLab(list, 'org-1', 'current', true).map(t => t.id)).toEqual(['own-org', 'public', 'current'])
    expect(templatesForLab(list, null, '', true).map(t => t.id)).toEqual(['public'])
  })
  it('offers a desktop template only while the platform shows desktops, or to the lab already on it', () => {
    const list = [
      { id: 'terminal', is_public: true, machine_display: 'terminal' as const },
      { id: 'desktop', is_public: true, machine_display: 'desktop' as const }
    ]
    expect(templatesForLab(list, 'org-1', '', true).map(t => t.id)).toEqual(['terminal', 'desktop'])
    expect(templatesForLab(list, 'org-1', '', false).map(t => t.id)).toEqual(['terminal'])
    expect(templatesForLab(list, 'org-1', 'desktop', false).map(t => t.id)).toEqual(['terminal', 'desktop'])
  })

  // ocf-core's browser rule (browser_refusal, LabNetwork.RefusedBy): '' runs in the browser.
  it('reads whether a template runs in the browser from ocf-core\'s refusal, not from the author\'s box', () => {
    expect(cannotRunInBrowser({ browser_ready: false, browser_refusal: '' }, 'local')).toBe(false)
    expect(cannotRunInBrowser({ browser_ready: true, browser_refusal: 'browser_vm_or_disks' }, 'by_account')).toBe(true)
    expect(cannotRunInBrowser({ browser_ready: true, browser_refusal: 'browser_image' }, 'incus')).toBe(false)
    expect(browserRefusalOf({ browser_ready: true, browser_refusal: 'browser_image' })).toBe('browser_image')
  })

  it('falls back on the author\'s box with an older ocf-core that sends no refusal', () => {
    expect(cannotRunInBrowser({ browser_ready: false }, 'local')).toBe(true)
    expect(cannotRunInBrowser({ browser_ready: true }, 'local')).toBe(false)
  })
})
