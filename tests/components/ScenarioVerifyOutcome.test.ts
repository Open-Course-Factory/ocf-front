/**
 * What a check found sits under the step's text, often below what the
 * learner has scrolled to: each new outcome brings itself into view.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ScenarioVerifyOutcome from '../../src/components/Terminal/ScenarioVerifyOutcome.vue'

const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })

describe('ScenarioVerifyOutcome', () => {
  it('scrolls into view when it appears, and again for each new check', async () => {
    const scroll = vi.fn()
    Element.prototype.scrollIntoView = scroll
    const w = mount(ScenarioVerifyOutcome, { props: { result: { passed: false, output: 'Le port vaut 80.' } as any }, global: { plugins: [i18n] } })
    await w.vm.$nextTick()
    expect(scroll).toHaveBeenCalledTimes(1)
    await w.setProps({ result: { passed: false, output: 'Le port vaut 80.' } as any })
    expect(scroll).toHaveBeenCalledTimes(2)
  })
})
