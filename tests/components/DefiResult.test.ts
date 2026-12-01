/**
 * The line a guest reads and shares at the end of a public challenge.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import DefiResult from '../../src/components/Challenges/DefiResult.vue'
import type { ScenarioSessionInfo } from '../../src/services/domain/scenario'

function mountResult(info: Partial<ScenarioSessionInfo>, locale: 'en' | 'fr' = 'fr') {
  const i18n = createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(DefiResult, {
    props: { number: 6, title: 'Le serveur ne démarre plus', stepCount: 3, info: info as ScenarioSessionInfo },
    global: { plugins: [i18n], stubs: { 'router-link': { template: '<a><slot /></a>' }, InstanceBrand: true } }
  })
}

const line = (w: ReturnType<typeof mountResult>) => w.get('[data-testid="defi-result-line"]').text()

describe('DefiResult', () => {
  it('says the time, the steps and the hints', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 })))
      .toBe('Défi 6 réussi en 4 min 12 · 3/3 étapes · 1 indice — Et vous ?')
  })

  it('counts hints in the plural, and none as none', () => {
    expect(line(mountResult({ duration_seconds: 60, plausible: true, hints_used: 2 }))).toContain('· 2 indices —')
    expect(line(mountResult({ duration_seconds: 60, plausible: true, hints_used: 0 }))).toContain('· sans indice —')
  })

  it('leaves the time out when ocf-core found it implausible, and says why', () => {
    const w = mountResult({ duration_seconds: 20, plausible: false, hints_used: 0 })
    expect(line(w)).toBe('Défi 6 réussi · 3/3 étapes · sans indice — Et vous ?')
    expect(w.text()).toContain('le temps ne compte pas')
  })

  it('leaves the hints out when ocf-core does not count them', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true }))).toBe('Défi 6 réussi en 4 min 12 · 3/3 étapes — Et vous ?')
  })

  it('speaks English', () => {
    expect(line(mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 }, 'en')))
      .toBe('Challenge 6 solved in 4 min 12 s · 3/3 steps · 1 hint — Your turn?')
  })

  it('shares the challenge link with the line on X', async () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const w = mountResult({ duration_seconds: 252, plausible: true, hints_used: 1 })
    await w.get('[data-testid="defi-share-x"]').trigger('click')
    const url = decodeURIComponent(String(open.mock.calls[0][0]))
    expect(url).toMatch(/^https:\/\/twitter\.com\/intent\/tweet/)
    expect(url).toContain('/defi/6')
    expect(url).toContain('Défi 6 réussi en 4 min 12')
    open.mockRestore()
  })
})
