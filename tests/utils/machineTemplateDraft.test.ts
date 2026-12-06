import { describe, it, expect } from 'vitest'
import { copyDraft, draftFrom, draftIsComplete, draftMissing, newTemplateDraft, templatePayload } from '../../src/utils/machineTemplateDraft'

const stored = {
  ...newTemplateDraft(),
  id: 't1', organization_id: 'org-1', created_by_id: 'u1', is_public: true, frozen_at: '2026-12-01',
  name: 'debian-web', title: 'Web server',
  disks: [{ name: 'data', size_gb: 8, type: 'filesystem' as const, path: '/srv' }],
  compatible_instance_types: [{ instance_type: 'debian', os_type: 'deb' }]
}

describe('machine template drafts', () => {
  it('sends only what the editor edits', () => {
    const payload = templatePayload(stored)
    expect(payload).not.toHaveProperty('id')
    expect(payload).not.toHaveProperty('organization_id')
    expect(payload).not.toHaveProperty('frozen_at')
    expect(payload.title).toBe('Web server')
  })

  it('sends the category a template is filed under by its id, none for a new template', () => {
    const payload = templatePayload(draftFrom({ ...stored, category: { id: 'c-web', name: 'Web' } }))
    expect(payload.category_id).toBe('c-web')
    expect(payload).not.toHaveProperty('category')
    expect(templatePayload(newTemplateDraft()).category_id).toBeNull()
  })

  it('fills the fields a stored template leaves out, and does not share its lists', () => {
    const draft = draftFrom({ ...stored, ports: undefined } as any)
    expect(draft.ports).toEqual([])
    draft.disks[0].size_gb = 20
    expect(stored.disks[0].size_gb).toBe(8)
  })

  it('copies the recipe under a new title, without the original\'s identity', () => {
    const copy = copyDraft(stored, 'Copy of Web server')
    expect(copy.id).toBeUndefined()
    expect(copy.frozen_at).toBeUndefined()
    expect(copy.is_public).toBeUndefined()
    expect(copy.title).toBe('Copy of Web server')
    expect(copy.name).toBe('debian-web-copy')
    expect(copy.compatible_instance_types).toEqual([{ instance_type: 'debian', os_type: 'deb' }])
  })

  it('needs a name, a title, a distribution and valid disks to save', () => {
    expect(draftIsComplete({ ...draftFrom(stored), disks: [{ name: 'd', size_gb: 4, type: 'block' }] })).toBe(false)
    expect(draftIsComplete(newTemplateDraft())).toBe(false)
    expect(draftIsComplete(draftFrom(stored))).toBe(true)
    expect(draftIsComplete({ ...draftFrom(stored), name: '  ' })).toBe(false)
  })
  it('refuses a distribution its kind does not offer, once the catalog is known', () => {
    const catalog = [{ name: 'debian', instance_kinds: ['container' as const] }, { name: 'opnsense', instance_kinds: ['vm' as const] }]
    const vm = { ...draftFrom(stored), instance_kind: 'vm' as const }
    expect(draftIsComplete(vm, catalog)).toBe(false)
    expect(draftIsComplete({ ...vm, compatible_instance_types: [{ instance_type: 'opnsense' }] }, catalog)).toBe(true)
    expect(draftIsComplete(vm, [])).toBe(true)
  })
  it('holds the limits ocf-core holds: name and title lengths, a DNS hostname', () => {
    const ok = draftFrom(stored)
    expect(draftMissing(ok)).toBe('')
    expect(draftMissing({ ...ok, name: 'n'.repeat(256) })).toBe('name')
    expect(draftMissing({ ...ok, title: 't'.repeat(501) })).toBe('title')
    expect(draftMissing({ ...ok, hostname: 'Web_Server' })).toBe('hostname')
    expect(draftMissing({ ...ok, hostname: '-web' })).toBe('hostname')
    expect(draftMissing({ ...ok, hostname: 'h'.repeat(64) })).toBe('hostname')
    expect(draftMissing({ ...ok, hostname: 'web-1' })).toBe('')
    expect(draftMissing({ ...ok, hostname: '' })).toBe('')
  })
})
