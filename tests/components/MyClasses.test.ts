/**
 * Mes classes (board 455, Main and Empty; decisions 1-8): the classes and the
 * groups the caller runs, in every organisation, one section each. It updates
 * itself; a box shows the archived classes; "Nouvelle classe" asks for the
 * organisation only when there is a choice; someone with no class reads what
 * to do next.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() } }))
const push = vi.fn()
vi.mock('vue-router', async original => ({ ...(await original<typeof import('vue-router')>()), useRouter: () => ({ push }) }))
const organizations = ref<Record<string, unknown>[]>([])
vi.mock('../../src/stores/organizations', () => ({
  isPersonalOrganizationRecord: (org?: { organization_type?: string }) => org?.organization_type === 'personal',
  useOrganizationsStore: () => ({
    get organizations() { return organizations.value },
    get businessOrganizations() { return organizations.value.filter(o => o.organization_type === 'team') },
  }),
}))
const planAllowsClassrooms = ref<boolean | null>(true)
vi.mock('../../src/composables/useClassroomEntitlement', () => ({ useClassroomEntitlement: () => ({ planAllowsClassrooms }) }))
vi.mock('../../src/composables/useVisiblePolling', () => ({ useVisiblePolling: vi.fn() }))

import axios from 'axios'
import MyClasses from '../../src/components/Pages/MyClasses.vue'
import EmptyState from '../../src/components/Common/EmptyState.vue'

const ORG_A = { id: 'org-a', display_name: 'Solution Exemple', organization_type: 'team', current_user_role: 'owner' }
const ORG_B = { id: 'org-b', display_name: 'École Exemple', organization_type: 'team', current_user_role: 'manager' }
const row = (fields: Record<string, unknown>) => ({
  group_id: 'x', name: '', organization_id: 'org-a', caller_role: 'owner', is_active: true, is_expired: false,
  member_count: 0, learner_count: 0, live_session_count: 0, assignments: [], course_days: [], ...fields,
})
const ROWS = [
  row({ group_id: 'm2', display_name: 'Docker M2' }),
  row({ group_id: 'b2', display_name: 'Linux B2', archived_at: '2026-10-11T00:00:00Z' }),
  row({ group_id: 'tp2', display_name: 'Groupe TP2', organization_id: 'org-b', parent_group_id: 'r1', parent_display_name: 'Réseaux B1' }),
]

async function mountPage(rows: unknown[] = ROWS) {
  setActivePinia(createPinia())
  vi.mocked(axios.get).mockResolvedValue({ data: rows })
  const w = mount(MyClasses, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: {
        RouterLink: { props: ['to'], template: '<a :data-to="typeof to === \'string\' ? to : JSON.stringify(to)"><slot /></a>' },
        EntityModal: { name: 'EntityModal', props: ['visible', 'fixedValues', 'title', 'saveText'], template: '<div />' },
        ClassConsoleRow: { name: 'ClassConsoleRow', props: ['row'], template: '<tr data-testid="class-row"><td>{{ row.label }}</td></tr>' },
      },
    },
  })
  await flushPromises()
  return w
}
const labels = (w: Awaited<ReturnType<typeof mountPage>>) => w.findAll('[data-testid="class-row"]').map(r => r.text())

describe('Mes classes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    organizations.value = [ORG_A, ORG_B]
    planAllowsClassrooms.value = true
  })

  it('shows every organisation in its own section, with a link to its Classes page, from one request', async () => {
    const w = await mountPage()
    const sections = w.findAll('[data-testid="console-section"]')

    expect(sections.map(s => s.find('h2').text())).toEqual(['École Exemple', 'Solution Exemple'])
    expect(sections[1].find('a').attributes('data-to')).toBe('/organizations/org-a/classes')
    expect(labels(w)).toEqual(['Réseaux B1 › Groupe TP2', 'Docker M2'])
    expect(axios.get).toHaveBeenCalledTimes(1)
  })

  it('shows the archived classes when the box is ticked', async () => {
    const w = await mountPage()
    await w.get('[data-testid="show-archived"]').setValue(true)

    expect(labels(w)).toContain('Linux B2')
  })

  it('narrows the list to the classes whose name matches', async () => {
    const w = await mountPage()
    await w.get('[data-testid="class-search"]').setValue('docker')
    await new Promise(resolve => setTimeout(resolve, 400))
    await flushPromises()

    expect(labels(w)).toEqual(['Docker M2'])
  })

  it('asks for the organisation only when the caller can create a class in several', async () => {
    let w = await mountPage()
    await w.get('[data-testid="create-class"]').trigger('click')
    expect(w.getComponent({ name: 'EntityModal' }).props('fixedValues')).toEqual({ parent_group_id: '' })
    expect(w.getComponent({ name: 'EntityModal' }).props('title')).toBe('Nouvelle classe')
    expect(w.getComponent({ name: 'EntityModal' }).props('saveText')).toBe('Créer la classe')

    organizations.value = [ORG_A, { ...ORG_B, current_user_role: 'member' }]
    w = await mountPage()
    await w.get('[data-testid="create-class"]').trigger('click')
    expect(w.getComponent({ name: 'EntityModal' }).props('fixedValues')).toEqual({ parent_group_id: '', organization_id: 'org-a' })
  })

  it('offers a new class to someone with an organisation and no class', async () => {
    const w = await mountPage([])

    expect(w.text()).toContain("Vous n'avez pas encore de classe")
  })

  it('offers to create an organisation to someone without one', async () => {
    organizations.value = []
    const w = await mountPage([])

    expect(w.text()).toContain("Pour ouvrir une classe, créez d'abord une organisation")
    expect(w.find('[data-testid="create-class"]').exists()).toBe(false)
  })

  it('points to the Formateur plan when the plan does not open a class', async () => {
    organizations.value = []
    planAllowsClassrooms.value = false
    const w = await mountPage([])

    expect(w.text()).toContain('Vous ne pouvez pas encore ouvrir de classe avec votre offre')
    expect(w.text()).not.toMatch(/\bplan\b/)
    await w.getComponent(EmptyState).get('button').trigger('click')
    expect(push).toHaveBeenCalledWith({ name: 'AccountPlans', query: { highlight: 'classes' } })
  })

  it('says it could not load the classes, and tries again on request', async () => {
    setActivePinia(createPinia())
    vi.mocked(axios.get).mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: ROWS })
    const w = mount(MyClasses, {
      global: {
        plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
        stubs: { RouterLink: { template: '<a><slot /></a>' }, EntityModal: true, ClassConsoleRow: { props: ['row'], template: '<tr data-testid="class-row" />' } },
      },
    })
    await flushPromises()
    expect(w.text()).toContain("Labinux n'a pas pu charger vos classes. Vérifiez votre connexion, puis réessayez.")

    await w.get('[data-testid="retry"]').trigger('click')
    await flushPromises()
    expect(w.findAll('[data-testid="class-row"]')).toHaveLength(2)
  })
})
