/**
 * The relays page: an operator adds a relay and gets its key once, to put in
 * the relay's RELAY_KEY; the page also shows the key relays check tokens with
 * (their RELAY_CORE_PUBLIC_KEY).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, reactive } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const get = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({ default: { get } }))
const store = reactive({ createdKey: '', regenerateKey: vi.fn() })
const showConfirm = vi.hoisted(() => vi.fn())
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showConfirm, showError: vi.fn() })
}))
vi.mock('../../src/stores/localMachineRelays', () => ({ useLocalMachineRelaysStore: () => store }))

import LocalMachineRelays from '../../src/components/Pages/Admin/LocalMachineRelays.vue'

// The page's own buttons sit in the list's toolbar, and on each relay's row.
const EntityStub = defineComponent({
  setup: (_, { slots }) => () => h('div', [slots['toolbar-extra']?.(), slots.actions?.({ entity: { id: 'r1' } })])
})

function mountPage() {
  return mount(LocalMachineRelays, {
    global: { plugins: [createTestI18n()], stubs: { Entity: EntityStub, teleport: true } },
  })
}

describe('Admin relays page', () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  beforeEach(() => {
    store.createdKey = ''
    store.regenerateKey = vi.fn(async () => { store.createdKey = 'new-secret' })
    showConfirm.mockReset()
    writeText.mockClear()
    get.mockReset().mockResolvedValue({ data: { public_key: 'cHViLWtleQ==' } })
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

  it('regenerates a relay\'s key once confirmed, and shows the new one once', async () => {
    showConfirm.mockResolvedValueOnce(true)
    const wrapper = mountPage()
    await wrapper.get('[data-testid="relay-regenerate-key"]').trigger('click')
    await flushPromises()
    expect(showConfirm.mock.calls[0][0]).toContain('reconfigure')
    expect(store.regenerateKey).toHaveBeenCalledWith('r1')
    expect((wrapper.get('[data-testid="relay-created-key"]').element as HTMLInputElement).value).toBe('new-secret')
  })

  it('keeps a relay\'s key when the operator cancels', async () => {
    showConfirm.mockResolvedValueOnce(false)
    const wrapper = mountPage()
    await wrapper.get('[data-testid="relay-regenerate-key"]').trigger('click')
    await flushPromises()
    expect(store.regenerateKey).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="relay-created-key"]').exists()).toBe(false)
  })

  it('shows the key relays check tokens with, to copy into their RELAY_CORE_PUBLIC_KEY', async () => {
    const wrapper = mountPage()
    await flushPromises()
    expect(get).toHaveBeenCalledWith('/local-machine-relays/public-key')
    await wrapper.get('[data-testid="relay-public-key-open"]').trigger('click')
    expect((wrapper.get('[data-testid="relay-public-key"]').element as HTMLInputElement).value).toBe('cHViLWtleQ==')
    await wrapper.get('[data-testid="relay-public-key-copy"]').trigger('click')
    expect(writeText).toHaveBeenCalledWith('cHViLWtleQ==')
  })

  // ocf-core answers 404 without a signing key: no machine gets a relay.
  it('says the relays are off when the platform has no signing key', async () => {
    get.mockRejectedValueOnce({ response: { status: 404 } })
    const wrapper = mountPage()
    await flushPromises()
    await wrapper.get('[data-testid="relay-public-key-open"]').trigger('click')
    expect(wrapper.find('[data-testid="relay-public-key"]').exists()).toBe(false)
    expect(wrapper.get('[data-testid="relay-public-key-missing"]').text()).toContain('LOCAL_MACHINE_RELAY_SIGNING_KEY')
  })
})
