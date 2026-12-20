/**
 * Tests for useEndStateConfig — the shared end-of-session banner config used
 * by TerminalViewer (overlay) and TerminalSessionView (banner).
 *
 * Issue #272 / ocf-core #388: the backend now emits a distinct state='revoked'
 * when a session is terminated for billing / entitlement reasons (plan lapse,
 * license revocation). Today the frontend funnels this into the
 * "Session Expired — you reached your time limit" copy, which is dishonest and
 * high-stakes when it happens mid-exam. The fix adds a `revoked` reason with
 * HONEST, ACTIONABLE copy pointing the learner at their subscription/trainer.
 *
 * These tests pin the honest-copy contract for `revoked` (RED today — the
 * `revoked` reason does not exist, so getEndStateConfig('revoked') throws) and
 * guard that `expired` still shows the time-limit copy (green regression fence).
 */

import { describe, it, expect } from 'vitest'
import { computed, defineComponent, h, provide } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import {
  useEndStateConfig,
  type EndStateReason
} from '../../src/composables/useEndStateConfig'
import { BACK_LINK, type BackLink } from '../../src/composables/useBackTarget'

function createTestI18n(locale: 'en' | 'fr' = 'en') {
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false
  })
}

/**
 * Run the composable inside a fake setup() so it can access useI18n(), then
 * return getEndStateConfig for the given reason in the given locale.
 */
function getConfig(
  reason: EndStateReason,
  locale: 'en' | 'fr' = 'en',
  options?: { hasScenario?: boolean; canContinue?: boolean }
) {
  let captured!: ReturnType<ReturnType<typeof useEndStateConfig>['getEndStateConfig']>
  const Dummy = defineComponent({
    setup() {
      const { getEndStateConfig } = useEndStateConfig()
      captured = getEndStateConfig(reason, options)
      return () => h('div')
    }
  })
  mount(Dummy, { global: { plugins: [createTestI18n(locale)] } })
  return captured
}

describe('useEndStateConfig — revoked (billing/entitlement stop)', () => {
  it('English: honest title/body — subscription or license no longer active, NOT a time limit', () => {
    const config = getConfig('revoked' as EndStateReason, 'en')

    expect(config.title).toBe('Session ended')
    expect(config.body).toBe(
      'Your session was stopped because your subscription or license is no longer active. Contact your trainer or check your subscription to continue.'
    )

    // The dishonest failure mode is reusing the time-limit copy. Guard against it.
    expect(config.body).not.toContain('time limit')
    expect(config.title).not.toContain('Expired')
  })

  it('French: honest title/body — abonnement ou licence plus actif, PAS une limite de temps', () => {
    const config = getConfig('revoked' as EndStateReason, 'fr')

    expect(config.title).toBe('Session interrompue')
    expect(config.body).toBe(
      "Votre session a été arrêtée car votre abonnement ou votre licence n'est plus actif. Contactez votre formateur ou vérifiez votre abonnement pour continuer."
    )

    expect(config.body).not.toContain('limite de temps')
    expect(config.title).not.toContain('expirée')
  })

  it('offers an actionable primary CTA to the subscription page + secondary back to sessions', () => {
    const config = getConfig('revoked' as EndStateReason, 'en')

    expect(config.primary).toEqual({ kind: 'route', label: 'Check my subscription', route: { name: 'AccountPlans' } })
    expect(config.secondary).toEqual({ kind: 'route', label: 'Back to Sessions', route: { name: 'TerminalSessions' } })
    // A revocation is not a success — the tone must not read as celebratory.
    expect(config.tone).not.toBe('success')
  })
})

describe('useEndStateConfig — disconnected (live-session reconnect)', () => {
  it('English: honest copy — connection lost, environment still running', () => {
    const config = getConfig('disconnected' as EndStateReason, 'en')

    expect(config.title).toBe('Terminal Disconnected')
    expect(config.body).toContain('still running')
    // A disconnect is recoverable — it must NOT read as a terminal end.
    expect(config.body).not.toContain('has ended')
    expect(config.title).not.toContain('Expired')
  })

  it('French: honest copy — connexion perdue, environnement toujours actif', () => {
    const config = getConfig('disconnected' as EndStateReason, 'fr')

    expect(config.title).toBe('Terminal déconnecté')
    expect(config.body).toContain('toujours actif')
  })

  it('primary button is a Reconnect ACTION (not a route navigation)', () => {
    const config = getConfig('disconnected' as EndStateReason, 'en')

    expect(config.primary).toEqual({ kind: 'action', label: 'Reconnect', actionKey: 'reconnect' })
    // tone must not read as celebratory — this is an interruption.
    expect(config.tone).not.toBe('success')
  })

  it('offers a secondary End Session ACTION (stop the still-running environment)', () => {
    const config = getConfig('disconnected' as EndStateReason, 'en')

    expect(config.secondary).toEqual({ kind: 'action', label: 'End Session', actionKey: 'endSession' })
  })

  it('French: secondary End Session label is localized', () => {
    const config = getConfig('disconnected' as EndStateReason, 'fr')

    expect(config.secondary?.label).toBe('Terminer la session')
  })
})

describe('useEndStateConfig — run_over (crash-trap permadeath)', () => {
  it('English: the run ended and the machine is closed — not a platform failure', () => {
    const config = getConfig('run_over' as EndStateReason, 'en')

    expect(config.title).toBe('Run Over')
    expect(config.body).toContain('part of the challenge')
    // The whole point: it must not claim the environment survives, and must not
    // read as something the platform got wrong.
    expect(config.body).not.toContain('still running')
    expect(config.body).not.toContain('temporary')
  })

  it('French: partie terminée, cela fait partie du défi', () => {
    const config = getConfig('run_over' as EndStateReason, 'fr')

    expect(config.title).toBe('Partie terminée')
    expect(config.body).toContain('fait partie du défi')
    expect(config.body).not.toContain('toujours actif')
  })

  it('offers NO reconnect affordance — the session is already abandoned server-side', () => {
    const config = getConfig('run_over' as EndStateReason, 'en')

    expect(config.primary.kind).toBe('route')
    expect(config.secondary?.kind).toBe('route')
    // An 'action' button here would be a Reconnect/End Session control; there
    // is nothing left to reconnect to or to end.
    expect(JSON.stringify(config)).not.toContain('reconnect')
  })

  it('points at relaunching the scenario as the primary way forward', () => {
    const config = getConfig('run_over' as EndStateReason, 'en')

    expect(config.primary).toEqual({
      kind: 'route',
      label: 'Relaunch the lab',
      route: { name: 'MyLabs' }
    })
    // A destroyed run is not a success, and not a platform error either.
    expect(config.tone).not.toBe('success')
    expect(config.tone).not.toBe('danger')
  })
})

describe('useEndStateConfig — expired guard (regression fence)', () => {
  it('English: expired still shows the time-limit copy (unchanged)', () => {
    const config = getConfig('expired', 'en')
    expect(config.title).toBe('Session Expired')
    expect(config.body).toContain('time limit')
  })

  it('French: expired still shows the time-limit copy (unchanged)', () => {
    const config = getConfig('expired', 'fr')
    expect(config.title).toBe('Session expirée')
    expect(config.body).toContain('limite de temps')
  })
})

describe('useEndStateConfig — completed (continue on a live machine)', () => {
  it('offers Continue experimenting as an in-place action while the machine runs', () => {
    const config = getConfig('completed', 'en', { canContinue: true })

    expect(config.primary).toEqual({ kind: 'action', label: 'Continue experimenting', actionKey: 'continue' })
    expect(config.secondary).toEqual({ kind: 'route', label: 'View My Labs', route: { name: 'MyLabs' } })
  })

  it('French: Continue label is localized', () => {
    const config = getConfig('completed', 'fr', { canContinue: true })

    expect(config.primary.label).toBe('Continuer à expérimenter')
  })

  it('without a live machine, keeps the navigation-only buttons', () => {
    const config = getConfig('completed', 'en')

    expect(config.primary).toEqual({ kind: 'route', label: 'View My Labs', route: { name: 'MyLabs' } })
    expect(config.secondary).toEqual({ kind: 'route', label: 'Back to Sessions', route: { name: 'TerminalSessions' } })
  })
})

describe('useEndStateConfig — the page\'s back link', () => {
  const backLink = (target: string, label: string, pageName: string): BackLink =>
    ({ target: computed(() => target), label: computed(() => label), pageName: computed(() => pageName) })

  function configInside(reason: EndStateReason, back: BackLink, options?: { hasScenario?: boolean }) {
    let captured!: ReturnType<ReturnType<typeof useEndStateConfig>['getEndStateConfig']>
    const EndScreen = defineComponent({
      setup() {
        captured = useEndStateConfig().getEndStateConfig(reason, options)
        return () => h('div')
      }
    })
    const Page = defineComponent({
      setup() {
        provide(BACK_LINK, back)
        return () => h(EndScreen)
      }
    })
    mount(Page, { global: { plugins: [createTestI18n()] } })
    return captured
  }

  it('leads an end screen inside the lab page where the page\'s back link leads', () => {
    const config = configInside('revoked', backLink('/my-machines', 'Back to my machines', 'MyMachines'))
    expect(config.secondary).toEqual({ kind: 'route', label: 'Back to my machines', route: '/my-machines' })
  })

  it('shows one button when "back" is the page the primary button already opens', () => {
    const config = configInside('abandoned', backLink('/labs?tab=done', 'Back to my labs', 'MyLabs'))
    expect(config.primary).toEqual({ kind: 'route', label: 'View My Labs', route: { name: 'MyLabs' } })
    expect(config.secondary).toBeUndefined()
  })
})

describe('useEndStateConfig — a stopped machine session', () => {
  // Its button leads wherever the page's back link leads, so the text names no page.
  it.each([
    ['en', 'This terminal session is stopped. You can start a new one at any time.'],
    ['fr', 'Cette session terminal est arrêtée. Vous pouvez en démarrer une nouvelle à tout moment.']
  ] as const)('says what happened without naming a page (%s)', (locale, body) => {
    expect(getConfig('stopped', locale).body).toBe(body)
  })
})
