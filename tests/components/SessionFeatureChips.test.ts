/** The options of a session: what the member can switch on first, the locked ones after. */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import SessionFeatureChips from '../../src/components/Terminal/SessionFeatureChips.vue'

const feature = (key: string, allowed: boolean, reason = '') => ({ key, name: key, description: `${key} description`, allowed, reason })

describe('SessionFeatureChips', () => {
  it('lists the options the member can switch on before the locked ones, each in their order', () => {
    const wrapper = mount(SessionFeatureChips, {
      props: { features: [feature('gpu', false, 'plan_disabled'), feature('docker', true), feature('nested', false, 'size_too_small'), feature('git', true)], enabled: {} },
      global: { plugins: [createTestI18n()] }
    })

    expect(wrapper.findAll('strong').map(s => s.text())).toEqual(['docker', 'git', 'gpu', 'nested'])
    expect(wrapper.findAll('label')[2].text()).toContain('Your plan does not include this option.')
  })
})
