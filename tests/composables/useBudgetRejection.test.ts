/**
 * A launch or a preview refused by the quota says, in machines, what fits —
 * the same sentence wherever the lab was started from.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createI18n } from 'vue-i18n'
import { useBudgetRejection } from '../../src/composables/useBudgetRejection'

function messageFor(err: unknown) {
  const Host = defineComponent({
    setup() {
      const { budgetRefusalMessage } = useBudgetRejection()
      return () => h('p', budgetRefusalMessage(err) ?? 'none')
    }
  })
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(Host, { global: { plugins: [i18n] } }).text()
}

const refusal = (data: Record<string, unknown>) => ({ response: { status: 403, data: { source: 'budget', ...data } } })

describe('useBudgetRejection — budgetRefusalMessage', () => {
  it('counts a lab in machines of its size', () => {
    expect(messageFor(refusal({ reason: 'budget_exhausted', error_message: 'budget rejected: budget_cpu_exceeded (remaining_cpu=1)', lab: { machines: 5, fits: 2, size: 'S' } })))
      .toContain('room for 2 S machines; this lab needs 5')
  })

  it('says no machine fits when the quota has room for none', () => {
    expect(messageFor(refusal({ reason: 'budget_exhausted', lab: { machines: 3, fits: 0, size: 'S' } })))
      .toBe('Your quota cannot start any machine right now; this lab needs 3.')
  })

  it('never shows the backend\'s raw budget reason', () => {
    expect(messageFor(refusal({ reason: 'budget_exhausted', error_message: 'budget rejected: budget_cpu_exceeded (remaining_cpu=1)' })))
      .not.toContain('budget_cpu_exceeded')
  })

  it('leaves other refusals to their own message', () => {
    expect(messageFor({ response: { status: 403, data: { reason: 'too_many_machines' } } })).toBe('none')
  })
})
