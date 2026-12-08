/**
 * A challenge with a theme picture shows it behind its billboard, in place of
 * the disc and the terminal drawing; without one, the billboard stays Labinux's.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import axios from 'axios'
import ChallengeBillboard from '../../src/components/Challenges/ChallengeBillboard.vue'

const CHALLENGE = { number: 3, title_fr: 'Le titre', title_en: '', hook_fr: 'Accroche', hook_en: '', estimated_minutes: 10, og_image_url: '', publish_at: '2026-12-01T08:00:00Z', step_count: 2 }

// jsdom loads no image: this one answers as the test says.
function picturesThat(load: boolean) {
  vi.stubGlobal('Image', class {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    set src(_url: string) { queueMicrotask(() => (load ? this.onload : this.onerror)?.()) }
  })
}

function mountBillboard() {
  axios.defaults.baseURL = 'https://api.example.com/api/v1'
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ChallengeBillboard, { props: { challenge: CHALLENGE }, global: { plugins: [i18n] } })
}

describe('ChallengeBillboard theme', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('shows the challenge\'s theme picture when it has one', async () => {
    picturesThat(true)
    const w = mountBillboard()
    await flushPromises()
    const board = w.get('.ocf-challenge-billboard')
    expect(board.classes()).toContain('ocf-challenge-billboard--themed')
    expect(board.attributes('style')).toContain('https://api.example.com/api/v1/public/challenges/3/background.png')
  })

  it('stays Labinux\'s billboard without one', async () => {
    picturesThat(false)
    const w = mountBillboard()
    await flushPromises()
    expect(w.get('.ocf-challenge-billboard').classes()).not.toContain('ocf-challenge-billboard--themed')
  })
})
