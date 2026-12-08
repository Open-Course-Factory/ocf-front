/**
 * The privacy policy says what the public challenges keep: the mailing list,
 * the runs without an account, and the statistics.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import Privacy from '../../src/components/Pages/Privacy.vue'

function openPolicy(locale: 'fr' | 'en') {
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(Privacy, { global: { plugins: [i18n] } }).get('[data-testid="privacy-challenges"]').text()
}

describe('Privacy policy, public challenges', () => {
  it('describes the mailing list, the runs without an account and the statistics, in French', () => {
    const text = openPolicy('fr')
    expect(text).toContain('consentement')
    expect(text).toContain('7 jours')
    expect(text).toContain('30 jours')
    expect(text).toContain('Aucune adresse IP')
  })

  it('says the same in English', () => {
    const text = openPolicy('en')
    expect(text).toContain('consent')
    expect(text).toContain('7 days')
    expect(text).toContain('30 days')
    expect(text).toContain('No IP address')
  })
})
