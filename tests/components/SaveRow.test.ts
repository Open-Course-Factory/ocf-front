import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import SaveRow from '../../src/components/Common/SaveRow.vue'

const mountRow = (props: Record<string, unknown>) =>
  mount(SaveRow, {
    props,
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })] }
  })

describe('SaveRow', () => {
  it('keeps its status line on screen, empty until something is saved', () => {
    const status = mountRow({ saved: '' }).get('[data-testid="save-status"]')
    expect(status.text()).toBe('')
    expect(status.attributes('role')).toBe('status')
    expect(mountRow({ saved: 'Enregistré.' }).get('[data-testid="save-status"]').text()).toBe('Enregistré.')
  })

  it('cannot be clicked while it saves or when nothing changed', async () => {
    expect(mountRow({ saving: true }).get('[data-testid="save-button"]').text()).toBe('Enregistrement…')
    expect(mountRow({ saving: true }).get('[data-testid="save-button"]').attributes('disabled')).toBeDefined()
    expect(mountRow({ disabled: true }).get('[data-testid="save-button"]').attributes('disabled')).toBeDefined()
    const wrapper = mountRow({})
    await wrapper.get('[data-testid="save-button"]').trigger('click')
    expect(wrapper.emitted('save')).toHaveLength(1)
  })
})
