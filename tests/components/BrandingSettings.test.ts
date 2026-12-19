/**
 * The platform identity page (board 460, Réglages): "Enregistré" on the line
 * under the button that is always there, a refusal above it, and a form that
 * stays locked when the identity could not be read.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { reactive } from 'vue'

const store = reactive({
  branding: { name: 'Labinux', primary_color: '#2563eb', secondary_color: '#64748b', has_logo: false } as any,
  load: vi.fn(),
  save: vi.fn()
})

vi.mock('../../src/stores/branding', () => ({
  useBrandingStore: () => store,
  brandingLogoUrl: () => '',
  defaultBranding: { name: 'Labinux', primary_color: '#2563eb', secondary_color: '#64748b' }
}))

import BrandingSettings from '../../src/components/Pages/Admin/BrandingSettings.vue'

function mountPage() {
  return mount(BrandingSettings, {
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })] }
  })
}

describe('BrandingSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.load.mockResolvedValue(undefined)
    store.save.mockResolvedValue(undefined)
  })

  it('says the identity is saved on its reserved line', async () => {
    const wrapper = mountPage()
    await flushPromises()
    expect(wrapper.get('[data-testid="save-status"]').text()).toBe('')

    await wrapper.get('[data-testid="save-button"]').trigger('click')
    await flushPromises()

    expect(store.save).toHaveBeenCalled()
    expect(wrapper.get('[data-testid="save-status"]').text()).toContain('Identité enregistrée.')
  })

  it('says why a save was refused, above the button', async () => {
    store.save.mockRejectedValue(new Error('contrast'))
    const wrapper = mountPage()
    await flushPromises()

    await wrapper.get('[data-testid="save-button"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[data-testid="branding-refused"]').text()).toContain('Labinux refuse ces réglages.')
    expect(wrapper.get('[data-testid="save-status"]').text()).toBe('')
  })

  it('locks the form when the identity cannot be read', async () => {
    store.load.mockRejectedValue(new Error('down'))
    const wrapper = mountPage()
    await flushPromises()

    expect(wrapper.get('[data-testid="branding-load-error"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="save-button"]').attributes('disabled')).toBeDefined()
  })
})
