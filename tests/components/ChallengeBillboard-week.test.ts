/**
 * This week's challenge says when its week ends, the way a French speaker
 * says it: "du 8 au 14 décembre", the month named once when it does not change.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ChallengeBillboard from '../../src/components/Challenges/ChallengeBillboard.vue'

const challenge = (publish_at: string) => ({ number: 3, title_fr: 'Le titre', title_en: '', hook_fr: 'Accroche', hook_en: '', estimated_minutes: 10, og_image_url: '', publish_at, step_count: 2 })

function weekOf(publish_at: string) {
  vi.useFakeTimers({ now: Date.parse(publish_at) + 3600_000, toFake: ['Date'] })
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ChallengeBillboard, { props: { challenge: challenge(publish_at) }, global: { plugins: [i18n] } }).get('.labinux-challenge-billboard-week').text()
}

describe('ChallengeBillboard week', () => {
  afterEach(() => vi.useRealTimers())

  it('names the month once when the week stays in it', () => {
    expect(weekOf('2026-12-08T07:00:00Z')).toBe('du 8 au 14 décembre')
  })

  it('names both months when the week runs into the next one', () => {
    expect(weekOf('2026-12-29T07:00:00Z')).toBe('du 29 décembre au 4 janvier')
  })
})
