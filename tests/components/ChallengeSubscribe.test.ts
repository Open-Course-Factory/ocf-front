/**
 * The challenge e-mail: the sign-up form (on the result it keeps the run's
 * time, its guest token in the body) and the pages its links lead to.
 * Leaving the list waits for the visitor's click: a mail scanner opening the
 * link must not unsubscribe anyone.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const { subscribe, confirmSubscription, unsubscribe, subscriberResults, route } = vi.hoisted(() => ({
  subscribe: vi.fn(),
  confirmSubscription: vi.fn(),
  unsubscribe: vi.fn(),
  subscriberResults: vi.fn(),
  route: { query: {} as Record<string, string> }
}))

vi.mock('../../src/services/domain/challenges/publicChallengeService', async (orig) => ({
  ...(await orig<object>()),
  publicChallengeService: { subscribe, confirmSubscription, unsubscribe, subscriberResults }
}))
vi.mock('vue-router', async (orig) => ({ ...(await orig<object>()), useRoute: () => route }))

import ChallengeSubscribeForm from '../../src/components/Challenges/ChallengeSubscribeForm.vue'
import PublicChallengeEmail from '../../src/components/Pages/PublicChallengeEmail.vue'

const i18n = () => createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
const stubs = { 'router-link': { props: ['to'], template: '<a :href="to"><slot /></a>' }, PublicChallengeShell: { template: '<div><slot /></div>' } }

async function send(props: Record<string, unknown>) {
  const w = mount(ChallengeSubscribeForm, { props: { submitLabel: 'Sauvegarder', ...props }, global: { plugins: [i18n()], stubs } })
  await w.get('[data-testid="subscribe-email"]').setValue('a@b.fr')
  await w.get('form').trigger('submit')
  await flushPromises()
  return w
}

describe('ChallengeSubscribeForm', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps the run\'s time by sending its token, and says to open the e-mail', async () => {
    subscribe.mockResolvedValue(undefined)
    const w = await send({ runToken: 'guest.jwt' })
    expect(subscribe).toHaveBeenCalledWith('a@b.fr', 'fr', 'guest.jwt')
    expect(w.get('[data-testid="subscribe-status"]').text()).toContain('Ouvrez l\'e-mail')
  })

  it.each([[400, 'Vérifiez votre adresse'], [429, 'Trop de demandes'], [503, 'fermées']])('reads a %i as "%s"', async (status, text) => {
    subscribe.mockRejectedValue({ response: { status } })
    const w = await send({})
    expect(w.get('[data-testid="subscribe-status"]').text()).toContain(text)
  })
})

function mountPage(mode: 'confirm' | 'unsubscribe' | 'results') {
  return mount(PublicChallengeEmail, { props: { mode }, global: { plugins: [i18n()], stubs } })
}

describe('PublicChallengeEmail', () => {
  beforeEach(() => { vi.clearAllMocks(); route.query = { t: 'tok' } })

  it('confirms, and says the time was kept only when one was', async () => {
    confirmSubscription.mockResolvedValue({ email: 't***@x.fr', result_kept: { number: 6 } })
    const kept = mountPage('confirm')
    await flushPromises()
    expect(kept.get('[data-testid="mail-confirmed"]').text()).toContain('t***@x.fr')
    expect(kept.get('[data-testid="mail-kept"]').text()).toContain('#6')

    confirmSubscription.mockResolvedValue({ email: 't***@x.fr', result_kept: null })
    const plain = mountPage('confirm')
    await flushPromises()
    expect(plain.find('[data-testid="mail-kept"]').exists()).toBe(false)
  })

  it('unsubscribes only on the visitor\'s click', async () => {
    unsubscribe.mockResolvedValue(undefined)
    const w = mountPage('unsubscribe')
    await flushPromises()
    expect(unsubscribe).not.toHaveBeenCalled()
    await w.get('[data-testid="mail-unsubscribe"]').trigger('click')
    await flushPromises()
    expect(unsubscribe).toHaveBeenCalledWith('tok')
    expect(w.find('[data-testid="mail-unsubscribed"]').exists()).toBe(true)
  })

  it('reads a bad or used link the same on every page', async () => {
    confirmSubscription.mockRejectedValue({ response: { status: 404 } })
    const w = mountPage('confirm')
    await flushPromises()
    expect(w.find('[data-testid="mail-invalid"]').exists()).toBe(true)
    route.query = {}
    const none = mountPage('results')
    await flushPromises()
    expect(none.find('[data-testid="mail-invalid"]').exists()).toBe(true)
  })

  it('lists the times kept, newest first', async () => {
    subscriberResults.mockResolvedValue([
      { number: 1, title_fr: 'Un', title_en: 'One', duration_seconds: 252, hints_used: 1, plausible: true, completed_at: '2026-11-30T10:00:00Z' },
      { number: 3, title_fr: 'Trois', title_en: 'Three', duration_seconds: 400, hints_used: 0, plausible: true, completed_at: '2026-12-14T10:00:00Z' }
    ])
    const w = mountPage('results')
    await flushPromises()
    const rows = w.findAll('.ocf-mail-time')
    expect(rows.map(r => r.find('.ocf-mail-time-n').text())).toEqual(['#3', '#1'])
  })

  it('names each time\'s level', async () => {
    subscriberResults.mockResolvedValue([
      { number: 3, title_fr: 'Trois', title_en: 'Three', duration_seconds: 400, hints_used: 0, plausible: true, completed_at: '2026-12-14T10:00:00Z', level: 'expert' },
      { number: 3, title_fr: 'Trois', title_en: 'Three', duration_seconds: 250, hints_used: 0, plausible: true, completed_at: '2026-12-13T10:00:00Z', level: 'discovery' }
    ])
    const w = mountPage('results')
    await flushPromises()
    expect(w.findAll('.ocf-mail-time [data-testid="challenge-level-badge"]').map(b => b.text())).toEqual(['Expert', 'Découverte'])
  })
})
