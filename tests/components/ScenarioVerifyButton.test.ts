/**
 * The step's Verify button, and the outcome box shown with the step's text
 * (ScenarioVerifyOutcome): "Not yet." and the verify script's own words.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ScenarioVerifyButton from '../../src/components/Terminal/ScenarioVerifyButton.vue'
import ScenarioVerifyOutcome from '../../src/components/Terminal/ScenarioVerifyOutcome.vue'

const i18n = () => createI18n({ legacy: false, locale: 'en', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })

describe('ScenarioVerifyButton', () => {
  it('says Verify and emits verify on click', async () => {
    const wrapper = mount(ScenarioVerifyButton, { props: { isActive: true, isVerifying: false }, global: { plugins: [i18n()] } })
    const btn = wrapper.get('button.verify-btn')
    expect(btn.text()).toContain('Verify')
    expect(btn.attributes('disabled')).toBeUndefined()
    await btn.trigger('click')
    expect(wrapper.emitted('verify')).toHaveLength(1)
  })

  it('is disabled with a spinner while verifying', () => {
    const wrapper = mount(ScenarioVerifyButton, { props: { isActive: true, isVerifying: true }, global: { plugins: [i18n()] } })
    const btn = wrapper.get('button.verify-btn')
    expect(btn.attributes('disabled')).toBeDefined()
    expect(btn.find('svg.lucide-loader-circle').exists()).toBe(true)
    expect(btn.text()).toContain('Verifying')
  })

  it('is disabled when the step cannot be answered', () => {
    const wrapper = mount(ScenarioVerifyButton, { props: { isActive: false, isVerifying: false }, global: { plugins: [i18n()] } })
    expect(wrapper.get('button.verify-btn').attributes('disabled')).toBeDefined()
  })
})

describe('ScenarioVerifyOutcome', () => {
  it('says "Not yet." with the verify script\'s output on a failed check', () => {
    const wrapper = mount(ScenarioVerifyOutcome, { props: { result: { passed: false, output: '/tmp/a.txt is missing' } }, global: { plugins: [i18n()] } })
    const box = wrapper.get('[data-testid="scenario-verify-result"]')
    expect(box.classes()).toContain('failed')
    expect(box.text()).toContain('Not yet.')
    expect(box.text()).toContain('/tmp/a.txt is missing')
  })

  it('says the step is validated on a passed check', () => {
    const wrapper = mount(ScenarioVerifyOutcome, { props: { result: { passed: true } }, global: { plugins: [i18n()] } })
    const box = wrapper.get('[data-testid="scenario-verify-result"]')
    expect(box.classes()).toContain('passed')
    expect(box.text()).toContain('Step validated.')
  })
})
