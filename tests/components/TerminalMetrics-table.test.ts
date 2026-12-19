/**
 * The terminal backends page (board 460): one row per backend with one state
 * word, a row that says when its measures could not be read, and the
 * organisations a backend serves, unfolded from its row.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))

const backends = [
  { id: 'a', name: 'backend-a', connected: true, is_default: true },
  { id: 'b', name: 'backend-b', connected: true, is_default: false },
  { id: 'c', name: 'backend-c', connected: false, is_default: false },
  { id: 'd', name: 'backend-d', connected: true, is_default: false }
]
vi.mock('../../src/stores/terminalBackends', () => ({
  useTerminalBackendsStore: () => ({
    backends,
    defaultBackend: backends[0],
    fetchBackends: vi.fn().mockResolvedValue(backends),
    setSystemDefault: vi.fn()
  })
}))

const organizations = [
  { id: 'o1', name: 'lycee', display_name: 'Lycée Exemple', allowed_backends: ['b'] },
  { id: 'o2', name: 'atelier', display_name: 'Atelier Démo', allowed_backends: [] }
]
vi.mock('../../src/stores/organizations', () => ({
  useOrganizationsStore: () => ({ organizations, loadOrganizations: vi.fn().mockResolvedValue(undefined) })
}))

import axios from 'axios'
import TerminalMetrics from '../../src/components/Pages/Admin/TerminalMetrics.vue'

const measures: Record<string, unknown> = {
  a: { cpu_percent: 34, ram_percent: 52, ram_available_gb: 11.8, timestamp: 0 },
  b: { cpu_percent: 86, ram_percent: 71, ram_available_gb: 1.6, timestamp: 0 }
}

function mountPage() {
  return mount(TerminalMetrics, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })],
      stubs: { DropdownMenu: { template: '<div><slot /></div>' } }
    }
  })
}

const row = (wrapper: any, id: string) => wrapper.get(`[data-testid="backend-row-${id}"]`)

describe('TerminalMetrics — the backends table', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ;(axios.get as any).mockImplementation((url: string, config: any) => {
      if (url !== '/terminals/metrics') return Promise.reject(new Error(`unexpected ${url}`))
      const m = measures[config.params.backend]
      return m ? Promise.resolve({ data: m }) : Promise.reject(new Error('measures unavailable'))
    })
  })

  it('says each backend\'s state in one word', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(row(wrapper, 'a').get('[data-testid="backend-state"]').text()).toBe('Bon')
    expect(row(wrapper, 'b').get('[data-testid="backend-state"]').text()).toBe('À surveiller')
    expect(row(wrapper, 'c').get('[data-testid="backend-state"]').text()).toBe('Hors ligne')
    expect(wrapper.text()).toContain('3 backends sur 4 répondent.')
  })

  it('says so in the row when a backend\'s measures cannot be read', async () => {
    const wrapper = mountPage()
    await flushPromises()

    expect(row(wrapper, 'd').get('[data-testid="backend-state"]').text()).toBe('Mesures indisponibles')
  })

  it('unfolds the organisations a backend serves, chosen or by default, from the org list alone', async () => {
    const wrapper = mountPage()
    await flushPromises()

    await row(wrapper, 'a').get('[data-testid="backend-orgs-toggle"]').trigger('click')
    expect(wrapper.get('[data-testid="backend-orgs-a"]').text()).toContain('Atelier Démo')
    expect(wrapper.get('[data-testid="backend-orgs-a"]').text()).toContain('par défaut')

    await row(wrapper, 'b').get('[data-testid="backend-orgs-toggle"]').trigger('click')
    expect(wrapper.get('[data-testid="backend-orgs-b"]').text()).toContain('Lycée Exemple')
    expect(wrapper.get('[data-testid="backend-orgs-b"]').text()).toContain('choisie')

    const calls = (axios.get as any).mock.calls.map((c: any[]) => c[0])
    expect(calls.every((url: string) => url === '/terminals/metrics')).toBe(true)
  })
})
