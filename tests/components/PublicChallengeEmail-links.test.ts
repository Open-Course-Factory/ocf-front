/**
 * The challenge e-mail pages share one component: a link from one to another
 * (confirmed → my times → unsubscribe) must load the page it opens.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory, RouterView } from 'vue-router'
import { defineComponent, h } from 'vue'

vi.mock('../../src/services/domain/challenges/publicChallengeService', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/services/domain/challenges/publicChallengeService')>()),
  publicChallengeService: {
    confirmSubscription: vi.fn(async () => ({ email: 'r***@example.com', result_kept: { number: 1 } })),
    subscriberResults: vi.fn(async () => [{ number: 1, title_fr: 'Le serveur', title_en: 'The server', duration_seconds: 145, hints_used: 2, plausible: true, completed_at: '2026-12-02T10:00:00Z' }]),
    unsubscribe: vi.fn()
  }
}))

import PublicChallengeEmail from '../../src/components/Pages/PublicChallengeEmail.vue'

function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      ['/challenges/confirm', 'confirm'], ['/challenges/unsubscribe', 'unsubscribe'], ['/challenges/my-times', 'results'], ['/challenges/:n', 'x'], ['/challenges', 'x'], ['/', 'x']
    ].map(([p, mode]) => ({ path: p, component: PublicChallengeEmail, props: { mode } }))
  })
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const App = defineComponent({ render: () => h(RouterView) })
  router.push(path)
  return { router, mounted: router.isReady().then(() => mount(App, { global: { plugins: [router, i18n], stubs: { PublicChallengeShell: { template: '<div><slot /></div>' } } } })) }
}

describe('PublicChallengeEmail — links between its pages', () => {
  it('opens my times from the confirmed page', async () => {
    const { mounted } = mountAt('/challenges/confirm?t=tok')
    const w = await mounted
    await flushPromises()
    await w.get('a.ocf-mail-primary').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Le serveur')
  })

  it('asks before unsubscribing, from my times', async () => {
    const { mounted } = mountAt('/challenges/my-times?t=tok')
    const w = await mounted
    await flushPromises()
    await w.get('a.ocf-mail-unsub').trigger('click')
    await flushPromises()
    expect(w.text()).toContain('Ne plus recevoir les défis')
    expect(w.text()).not.toContain('Le serveur')
  })
})
