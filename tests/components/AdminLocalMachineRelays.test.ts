/**
 * The relays page: an operator adds a relay and gets its key once, to put in
 * the relay's RELAY_KEY; the page also shows the key relays check tokens with
 * (their RELAY_CORE_PUBLIC_KEY).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { reactive } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const store = reactive({ createdKey: '' })
vi.mock('../../src/stores/localMachineRelays', () => ({ useLocalMachineRelaysStore: () => store }))

import LocalMachineRelays from '../../src/components/Pages/Admin/LocalMachineRelays.vue'

function mountPage() {
  return mount(LocalMachineRelays, {
    global: { plugins: [createTestI18n()], stubs: { Entity: true, teleport: true } },
  })
}

describe('Admin relays page', () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  beforeEach(() => {
    store.createdKey = ''
    writeText.mockClear()
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
  })

  it('shows a new relay\'s key once, with a copy button, and forgets it once closed', async () => {
    const wrapper = mountPage()
    store.createdKey = 'relay-secret'
    await flushPromises()
    const shown = wrapper.get('[data-testid="relay-created-key"]')
    expect((shown.element as HTMLInputElement).value).toBe('relay-secret')
    expect(wrapper.text()).toContain('only once')
    await wrapper.get('[data-testid="relay-created-key-copy"]').trigger('click')
    expect(writeText).toHaveBeenCalledWith('relay-secret')

    await wrapper.get('[data-testid="relay-created-key-close"]').trigger('click')
    expect(store.createdKey).toBe('')
    expect(wrapper.find('[data-testid="relay-created-key"]').exists()).toBe(false)
  })
})
