/**
 * Plan et usage (board 457, Plan; decision 3): the plan the organisation really
 * uses, its owner's or one paid directly, and the machines running now. No plan
 * change from here: ocf-core always refused it.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const get = vi.fn()
vi.mock('axios', () => ({ default: { get: (...a: unknown[]) => get(...a) } }))
const me = { userId: 'claire' }
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => me }))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ params: { id: 'org-1' }, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
const space = {
  organizationId: ref('org-1'),
  organization: ref({ id: 'org-1', display_name: 'Solution Exemple', owner_user_id: 'claire' }),
  isOwner: ref(true),
  isOpen: ref(true),
  load: vi.fn(async () => {}),
}
vi.mock('../../src/composables/useOrganizationSpace', () => ({ useOrganizationPage: () => space }))

import OrganizationPlan from '../../src/components/Pages/OrganizationPlan.vue'

const NOT_FOUND = { response: { status: 404 } }
const FORMATEUR = { name: 'Formateur', max_session_duration_minutes: 480, network_access_enabled: true }
const in2h = new Date(Date.now() + 130 * 60_000 + 30_000).toISOString()

let api: Record<string, unknown>
function answer(url: string) {
  const key = Object.keys(api).find(k => url.endsWith(k))
  const value = key ? api[key] : NOT_FOUND
  return value === NOT_FOUND ? Promise.reject(NOT_FOUND) : Promise.resolve({ data: value })
}

async function mountPage() {
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(OrganizationPlan, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return w
}

describe('Plan et usage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    me.userId = 'claire'
    space.isOwner.value = true
    get.mockImplementation(answer)
    api = {
      '/members': [{ id: 'm1', user_id: 'claire', role: 'owner', user: { display_name: 'Claire Martin' } }],
      '/groups': [],
      '/terminal-usage': { plan_name: 'Formateur', is_fallback: true, users: [{ user_id: 'emma', display_name: 'Emma Petit' }] },
      '/features': FORMATEUR,
      '/terminal-sessions': { sessions: [
        { session_id: 's1', user_id: 'emma', state: 'running', machine_size: 'M', expires_at: in2h, lab_title: 'Docker : les volumes' },
        { session_id: 's2', user_id: 'emma', state: 'stopped', machine_size: 'S', expires_at: in2h },
      ] },
    }
  })

  it("shows the owner's plan, and to the owner the way to manage it in Mon compte", async () => {
    const plan = (await mountPage()).get('[data-testid="org-plan"]')

    expect(plan.get('h2').text()).toBe('Offre Formateur')
    expect(plan.get('[data-testid="org-plan-pill"]').text()).toBe('Offre de Claire Martin')
    expect(plan.text()).toContain("C'est l'offre de Claire Martin, propriétaire de l'organisation.")
    expect(plan.text()).toContain("C'est votre offre personnelle : si vous en changez, toute l'organisation en change avec vous.")
    expect(plan.getComponent(RouterLinkStub).props('to')).toBe('/account/subscription')
    expect(plan.findAll('.labinux-checklist li').map(li => li.text())).toContain("Sessions jusqu'à 8 h")
  })

  it('tells a manager who can change the plan, and offers no way to', async () => {
    me.userId = 'julien'
    space.isOwner.value = false
    const plan = (await mountPage()).get('[data-testid="org-plan"]')

    expect(plan.text()).toContain("Pour changer cette offre, adressez-vous à Claire Martin, propriétaire de l'organisation.")
    expect(plan.findComponent(RouterLinkStub).exists()).toBe(false)
  })

  // ocf-core reads the plan of org.OwnerUserID; an administrator passes the
  // owner's checks without being the owner.
  it('tells an administrator whose plan it is, not that it is theirs', async () => {
    me.userId = 'admin'
    const plan = (await mountPage()).get('[data-testid="org-plan"]')

    expect(plan.text()).toContain("Pour changer cette offre, adressez-vous à Claire Martin, propriétaire de l'organisation.")
    expect(plan.findComponent(RouterLinkStub).exists()).toBe(false)
    expect(get).not.toHaveBeenCalledWith('/organizations/org-1/features')
  })

  it('says it could not read the plan rather than calling it stopped', async () => {
    delete api['/terminal-usage']
    const w = await mountPage()

    expect(w.find('[data-testid="org-plan-stopped"]').exists()).toBe(false)
    expect(w.get('[data-testid="org-plan-error"]').text()).toContain("Labinux n'a pas pu lire l'offre de l'organisation.")
  })

  it('shows a plan the organisation pays directly', async () => {
    api['/subscription'] = { status: 'active', current_period_end: '2027-08-31T00:00:00Z', subscription_plan: { name: 'École', max_session_duration_minutes: 480 } }
    api['/terminal-usage'] = { plan_name: 'École', is_fallback: false, users: [] }
    const plan = (await mountPage()).get('[data-testid="org-plan"]')

    expect(plan.get('h2').text()).toBe('Offre École')
    expect(plan.get('[data-testid="org-plan-pill"]').text()).toBe('Payée en direct')
    expect(plan.text()).toContain("Payée directement à Labinux par Solution Exemple, jusqu'au 31/08/2027")
    expect(plan.text()).toContain('Vous réglez cette offre directement auprès de Labinux. Pour la modifier, contactez-nous.')
    expect(plan.findComponent(RouterLinkStub).exists()).toBe(false)
  })

  it('says when the organisation has no plan left', async () => {
    api['/terminal-usage'] = { plan_name: 'unknown', is_fallback: false, users: [] }
    const w = await mountPage()

    expect(w.get('[data-testid="org-plan-stopped"]').text()).toContain('Les classes restent visibles')
    expect(w.get('[data-testid="org-plan-pill"]').text()).toBe('Arrêtée')
    expect(w.get('[data-testid="org-machines"]').text()).toContain("Aucune : l'organisation n'a plus d'offre.")
  })

  it('lists the machines running now, with who runs them and when they stop', async () => {
    const machines = (await mountPage()).get('[data-testid="org-machines"]')

    expect(machines.text()).toContain("1 machine lancée par des membres de l'organisation.")
    const rows = machines.findAll('tbody tr')
    expect(rows).toHaveLength(1)
    expect(rows[0].text()).toContain('Emma Petit')
    expect(rows[0].text()).toContain('Docker : les volumes')
    expect(rows[0].text()).toContain('M')
    expect(rows[0].text()).toContain('2 h 10')
  })
})
