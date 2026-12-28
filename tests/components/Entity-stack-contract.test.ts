/**
 * The generic list stack (Entity.vue, EntityModal.vue) holds for EVERY store a
 * page hands it, not only for the one a test happens to build: each real store
 * is booted and checked against the same contract.
 *
 * - its list derives at least one column from the fieldList;
 * - the creation form renders a control for every creatable field;
 * - neither the list nor the form draws a FontAwesome icon (lucide only).
 *
 * A page that mounts <Entity> without its store in STORES fails the guard at
 * the bottom, so a new page cannot skip the contract.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import i18n from '../../src/i18n'
import { columnsFromFieldList } from '../../src/utils/tableColumns'
import EntityModal from '../../src/components/Modals/EntityModal.vue'
import Entity from '../../src/components/Pages/Entity.vue'

vi.mock('axios', () => {
  // One row for every list: a cursor page the list store reads, or the plain
  // list a member's own endpoint answers (/payment-methods/user, /invoices/user).
  const row = { id: 'row-1', name: 'Row one' }
  const oneRowPage = { data: { data: [row], nextCursor: null, hasMore: false, total: 1 } }
  const instance: any = {
    get: vi.fn((url: string) => Promise.resolve(url.endsWith('/user') ? { data: [row] } : oneRowPage)),
    post: vi.fn().mockResolvedValue({ data: {} }),
    patch: vi.fn().mockResolvedValue({ data: {} }),
    put: vi.fn().mockResolvedValue({ data: {} }),
    delete: vi.fn().mockResolvedValue({ data: {} }),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
  instance.create = () => instance
  return { default: instance }
})

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {}, path: '/', params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  createRouter: vi.fn(),
  createWebHistory: vi.fn()
}))

vi.mock('../../src/router', () => ({
  default: { push: vi.fn(), replace: vi.fn(), beforeEach: vi.fn(), currentRoute: { value: { path: '/', query: {} } } }
}))

import { useBillingAddressesStore } from '../../src/stores/billingAddresses'
import { useChaptersStore } from '../../src/stores/chapters'
import { useCoursesStore } from '../../src/stores/courses'
import { useGenerationsStore } from '../../src/stores/generations'
import { useInvoicesStore } from '../../src/stores/invoices'
import { usePagesStore } from '../../src/stores/pages'
import { usePaymentMethodsStore } from '../../src/stores/paymentMethods'
import { useSchedulesStore } from '../../src/stores/schedules'
import { useSectionsStore } from '../../src/stores/sections'
import { useSubscriptionPlansStore } from '../../src/stores/subscriptionPlans'
import { useThemesStore } from '../../src/stores/themes'
import { useLocalMachineRelayConnectionsStore } from '../../src/stores/localMachineRelayConnections'
import { useLocalMachineRelayPoolsStore } from '../../src/stores/localMachineRelayPools'
import { useLocalMachineRelaysStore } from '../../src/stores/localMachineRelays'
import { useMachineTemplateCategoriesStore } from '../../src/stores/machineTemplateCategories'
import { useLabTagsStore } from '../../src/stores/labTags'
import { useLearningPathsStore } from '../../src/stores/learningPaths'
import { useFeaturesStore } from '../../src/stores/features'
import { useProjectFilesStore } from '../../src/stores/projectFiles'
import { useScenarioSessionsStore } from '../../src/stores/scenarioSessions'
import { useScenarioStepHintsStore } from '../../src/stores/scenarioStepHints'
import { useScenarioStepsStore } from '../../src/stores/scenarioSteps'
import { useScenariosStore } from '../../src/stores/scenarios'

/** Page file (under src/components/Pages) → the store it hands to <Entity>. */
const STORES: Record<string, () => any> = {
  'BillingAddresses.vue': useBillingAddressesStore,
  'Chapters.vue': useChaptersStore,
  'Courses.vue': useCoursesStore,
  'Generations.vue': useGenerationsStore,
  'Invoices.vue': useInvoicesStore,
  'Pages.vue': usePagesStore,
  'PaymentMethods.vue': usePaymentMethodsStore,
  'Schedules.vue': useSchedulesStore,
  'Sections.vue': useSectionsStore,
  'SubscriptionPlans.vue': useSubscriptionPlansStore,
  'Themes.vue': useThemesStore,
  'Admin/LocalMachineRelayConnections.vue': useLocalMachineRelayConnectionsStore,
  'Admin/LocalMachineRelayPools.vue': useLocalMachineRelayPoolsStore,
  'Admin/LocalMachineRelays.vue': useLocalMachineRelaysStore,
  'Admin/MachineTemplateCategories.vue': useMachineTemplateCategoriesStore,
  'Admin/LabTags.vue': useLabTagsStore,
  'Admin/LearningPaths.vue': useLearningPathsStore,
  'Admin/PlatformSettings.vue': useFeaturesStore,
  'Admin/ProjectFiles.vue': useProjectFilesStore,
  'Admin/ScenarioSessions.vue': useScenarioSessionsStore,
  'Admin/ScenarioStepHints.vue': useScenarioStepHintsStore,
  'Admin/ScenarioSteps.vue': useScenarioStepsStore,
  'Admin/Scenarios.vue': useScenariosStore
}

/** A field the creation form deliberately leaves to a dedicated control. */
// An ordered pick of ids has no control in the form: its page draws one in the field's slot.
const NOT_IN_FORM_TYPES = ['subentity', 'ordered-ids']

function boot(page: string) {
  setActivePinia(createPinia())
  return STORES[page]()
}

describe('the Entity stack contract, over every store a page uses', () => {
  beforeEach(() => {
    i18n.global.locale.value = 'fr'
  })

  it.each(Object.keys(STORES))('%s: its list derives at least one column', page => {
    const store = boot(page)
    expect(columnsFromFieldList(store.fieldList).length).toBeGreaterThan(0)
  })

  it.each(Object.keys(STORES))('%s: the creation form renders every creatable field', page => {
    const store = boot(page)
    const wrapper = mount(EntityModal, {
      props: { visible: true, entity: null, entityStore: store, entityName: 'x' },
      global: { plugins: [i18n] },
      attachTo: document.body
    })
    const creatable = [...store.fieldList]
      .filter(([, field]: [string, any]) => field.toBeSet && !NOT_IN_FORM_TYPES.includes(field.type))
      .map(([name]: [string, any]) => name)
    expect(document.body.innerHTML, `${page}: the form draws a FontAwesome icon`).not.toMatch(/\bfa-/)
    for (const name of creatable) {
      expect(document.getElementById(name), `${page}: ${name}`).not.toBeNull()
    }
    wrapper.unmount()
  })

  it.each(Object.keys(STORES))('%s: the list draws no FontAwesome icon', async page => {
    const store = boot(page)
    const wrapper = mount(Entity, {
      props: { entityName: 'rows', entityStore: store },
      global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } }
    })
    await flushPromises()
    expect(wrapper.findAll('tbody tr'), `${page}: the row is drawn`).toHaveLength(1)
    expect(wrapper.html()).not.toMatch(/\bfa-/)
  })

  it('knows the store of every page that mounts <Entity>', () => {
    const sources = import.meta.glob('../../src/components/Pages/**/*.vue', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const pages = Object.entries(sources)
      .filter(([, source]) => /<Entity[\s>]/.test(source))
      .map(([path]) => path.replace('../../src/components/Pages/', ''))
    expect(pages.sort()).toEqual(Object.keys(STORES).sort())
  })
})
