/**
 * The overlay laid over a challenge's console while its machine boots: a long
 * phase must not look stalled, so the running one shows how long it has run.
 */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ChallengeBootOverlay from '../../src/components/Challenges/ChallengeBootOverlay.vue'

function mountOverlay(phase: string) {
  return mount(ChallengeBootOverlay, {
    props: { phase },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
  })
}

describe('ChallengeBootOverlay', () => {
  afterEach(() => vi.useRealTimers())

  it('counts the seconds of the running phase, from zero again when the next one starts', async () => {
    vi.useFakeTimers()
    const w = mountOverlay('terminal_creation')
    await vi.advanceTimersByTimeAsync(7000)
    expect(w.get('.ocf-challenge-boot-phase--now').text()).toBe('Démarrage du système · 7\u00a0s')

    await w.setProps({ phase: 'setup_script' })
    await vi.advanceTimersByTimeAsync(3000)
    expect(w.get('.ocf-challenge-boot-phase--done').text()).toBe('✓ Démarrage du système')
    expect(w.get('.ocf-challenge-boot-phase--now').text()).toBe('Préparation du lab · 3\u00a0s')
    w.unmount()
  })
})
