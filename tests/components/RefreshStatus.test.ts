import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

vi.mock('../../src/composables/useFormatters', () => ({ currentUserTimezone: () => 'UTC' }))

import RefreshStatus from '../../src/components/Admin/RefreshStatus.vue'

const mountStatus = (props: Record<string, unknown>) =>
  mount(RefreshStatus, {
    props: { refreshedAt: new Date('2026-12-19T14:32:00Z'), failed: false, refreshing: false, ...props },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { fr: {}, en: {} }, missingWarn: false, fallbackWarn: false })] }
  })

describe('RefreshStatus', () => {
  it('says when the figures were last refreshed', () => {
    expect(mountStatus({}).get('[data-testid="refresh-status"]').text()).toBe('Actualisé à 14:32')
  })

  it('says a failed refresh left older figures on screen', () => {
    expect(mountStatus({ failed: true }).get('[data-testid="refresh-status"]').text())
      .toBe('L\'actualisation a échoué\u00a0: les chiffres datent de 14:32.')
  })

  it('asks for a refresh, and not twice at once', async () => {
    const wrapper = mountStatus({})
    await wrapper.get('[data-testid="refresh-button"]').trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(mountStatus({ refreshing: true }).get('[data-testid="refresh-button"]').attributes('disabled')).toBeDefined()
  })
})
