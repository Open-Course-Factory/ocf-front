/**
 * Supprimer l'organisation (board 457, Settings "delete"): the owner confirms by
 * typing the organisation's name, then Labinux deletes it.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const deleteOrganization = vi.fn()
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ deleteOrganization: (id: string) => deleteOrganization(id) }),
}))
vi.mock('../../src/composables/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }))

import DeleteOrganizationPanel from '../../src/components/Organizations/DeleteOrganizationPanel.vue'

function mountPanel() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(DeleteOrganizationPanel, {
    props: { organization: { id: 'org-1', name: 'solution-exemple', display_name: 'Solution Exemple', group_count: 4 } as never, showAdminBadge: false },
    global: { plugins: [i18n] },
    attachTo: document.body,
  })
}
const inDialog = (selector: string) => document.body.querySelector(selector) as HTMLElement

describe('deleting an organisation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deleteOrganization.mockResolvedValue(undefined)
  })

  it('deletes only once the name is typed', async () => {
    const w = mountPanel()
    await w.get('[data-testid="org-delete"]').trigger('click')

    expect(inDialog('[role="alertdialog"]').textContent).toContain('Supprimer Solution Exemple ?')
    expect(inDialog('[role="alertdialog"]').textContent).toContain('Ses 4 classes, ses labs et leurs rapports seront supprimés.')
    expect((inDialog('[data-testid="org-delete-confirm"]') as HTMLButtonElement).disabled).toBe(true)

    const name = inDialog('[data-testid="org-delete-name"]') as HTMLInputElement
    name.value = 'Solution Exemple'
    name.dispatchEvent(new Event('input'))
    await flushPromises()
    inDialog('[data-testid="org-delete-confirm"]').click()
    await flushPromises()

    expect(deleteOrganization).toHaveBeenCalledWith('org-1')
    expect(w.emitted('deleted')).toHaveLength(1)
    w.unmount()
  })

  it('names no class count for an organisation without classes', async () => {
    const w = mountPanel()
    await w.setProps({ organization: { id: 'org-1', name: 'x', display_name: 'Solution Exemple', group_count: 0 } as never })
    await w.get('[data-testid="org-delete"]').trigger('click')

    expect(inDialog('[role="alertdialog"]').textContent).toContain('Ses labs et leurs rapports seront supprimés.')
    w.unmount()
  })
})
