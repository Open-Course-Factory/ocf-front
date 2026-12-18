/**
 * Former members (board 457, Members; ocf-core#492): the people who left when
 * their class was archived, waiting for their account's erasure. A manager can
 * reinstate them, the owner can also erase them now; a backend refusal reads as
 * the backend phrased it.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const reinstateMember = vi.fn()
const eraseMember = vi.fn()
vi.mock('../../src/services/domain/organization', () => ({
  organizationService: {
    reinstateMember: (...a: unknown[]) => reinstateMember(...a),
    eraseMember: (...a: unknown[]) => eraseMember(...a),
  }
}))
const toastError = vi.fn()
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: (...a: unknown[]) => toastError(...a) }) }))

import FormerMembersPanel from '../../src/components/Organizations/FormerMembersPanel.vue'

const former = (id: string, name: string, extra: Record<string, unknown> = {}) => ({
  id: `m-${id}`, user_id: id, role: 'member', joined_at: '2025-09-01T00:00:00Z',
  left_at: '2026-12-05T10:00:00Z', scheduled_erasure_at: '2027-01-05T10:00:00Z', erasure_blocked_reason: '',
  user: { display_name: name, email: `${id}@example.com` }, ...extra,
})
const CHLOE = former('chloe', 'Chloé Roux')
const KIM = former('kim', 'Kim Lee', { erasure_blocked_reason: 'member is still active in another organization' })
const ARCHIVED = { id: 'c1', name: 'b3', display_name: 'Linux B3', archived_at: '2026-12-05T10:00:00Z' }

function mountPanel(actor: { canManage: boolean, isOwner: boolean, role: string | null }) {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(FormerMembersPanel, {
    props: { organizationId: 'org-1', members: [CHLOE, KIM], actor, classesOf: (id: string) => id === 'chloe' ? [ARCHIVED] : [] },
    global: { plugins: [i18n] },
    attachTo: document.body,
  })
}
const rowOf = (w: ReturnType<typeof mountPanel>, name: string) =>
  w.findAll('[data-testid="former-row"]').find(r => r.text().includes(name))!

describe('former members', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    reinstateMember.mockResolvedValue(undefined)
    eraseMember.mockResolvedValue(undefined)
  })

  it('says which class each one left and when Labinux erases their account', () => {
    const row = rowOf(mountPanel({ canManage: true, isOwner: false, role: 'manager' }), 'Chloé Roux')

    expect(row.text()).toContain('Linux B3 · archivée le 05/12/2026')
    expect(row.text()).toContain('Effacement le 05/01/2027')
  })

  it('says why an erasure waits, in the backend words, and offers no erasure then', () => {
    const row = rowOf(mountPanel({ canManage: true, isOwner: true, role: 'owner' }), 'Kim Lee')

    expect(row.text()).toContain('member is still active in another organization')
    expect(row.find('[data-testid="former-erase"]').exists()).toBe(false)
  })

  it('lets a manager reinstate, not erase', async () => {
    const w = mountPanel({ canManage: true, isOwner: false, role: 'manager' })

    expect(rowOf(w, 'Chloé Roux').find('[data-testid="former-erase"]').exists()).toBe(false)
    await rowOf(w, 'Chloé Roux').get('[data-testid="former-reinstate"]').trigger('click')
    await flushPromises()

    expect(reinstateMember).toHaveBeenCalledWith('org-1', 'chloe')
    expect(w.emitted('changed')).toHaveLength(1)
  })

  it('lets the owner erase now, after a confirmation that says it cannot be undone', async () => {
    const w = mountPanel({ canManage: true, isOwner: true, role: 'owner' })

    await rowOf(w, 'Chloé Roux').get('[data-testid="former-erase"]').trigger('click')
    expect(document.body.querySelector('[role="alertdialog"]')!.textContent).toContain('Vous ne pourrez pas annuler')
    ;(document.body.querySelector('[data-testid="former-erase-confirm"]') as HTMLButtonElement).click()
    await flushPromises()

    expect(eraseMember).toHaveBeenCalledWith('org-1', 'chloe')
    expect(w.emitted('changed')).toHaveLength(1)
    w.unmount()
  })

  it('shows a refusal in the backend words', async () => {
    reinstateMember.mockRejectedValue({ response: { data: { error_message: 'the member outranks you' } } })
    const w = mountPanel({ canManage: true, isOwner: false, role: 'manager' })

    await rowOf(w, 'Chloé Roux').get('[data-testid="former-reinstate"]').trigger('click')
    await flushPromises()

    expect(toastError).toHaveBeenCalledWith('the member outranks you')
  })

  // A manager reaches only plain members here (memberRank.go, ReachPlainMembers).
  it('offers a manager nothing on a former instructor', () => {
    const w = mountPanel({ canManage: true, isOwner: false, role: 'manager' })
    const instructor = { ...CHLOE, role: 'teacher' }
    return w.setProps({ members: [instructor] }).then(() => {
      expect(w.find('[data-testid="former-reinstate"]').exists()).toBe(false)
    })
  })
})
