/**
 * The home page select shows the page the app opens. The server's default and
 * retired pages are not among the choices: the select was empty.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const store = reactive({
  settings: { default_landing_page: '/terminal-creation' },
  availablePages: [{ value: '/my-machines', label: 'Mes machines' }, { value: '/my-classes', label: 'Mes classes' }],
  updateSettings: vi.fn()
})
vi.mock('../../src/stores/userSettings', () => ({ useUserSettingsStore: () => store }))
vi.mock('../../src/stores/teacherGroups', () => ({ useTeacherGroupsStore: () => ({ ensureLoaded: vi.fn(), managesClassInCurrentOrganization: false }) }))
vi.mock('../../src/stores/organizations', () => ({ useOrganizationsStore: () => ({ currentOrganization: { id: 'o1' } }) }))

import NavigationSettings from '../../src/components/Settings/NavigationSettings.vue'

async function shown(page: string) {
  store.settings.default_landing_page = page
  const wrapper = mount(NavigationSettings, { global: { plugins: [createTestI18n()] } })
  await flushPromises()
  return (wrapper.find('select').element as HTMLSelectElement).value
}

describe('NavigationSettings', () => {
  it('shows the page that opens when the stored one is not on offer', async () => {
    expect(await shown('/terminal-creation')).toBe('/my-machines')
  })

  it('shows the chosen page', async () => {
    expect(await shown('/my-classes')).toBe('/my-classes')
  })
})
