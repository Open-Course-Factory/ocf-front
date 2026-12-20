/**
 * The lab page's back link leads to the page the person came from in this
 * tab, and names it.
 */

import { describe, it, expect, beforeEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createRouter, createMemoryHistory } from 'vue-router'
import { useBackTarget, type BackTargetSources } from '../../src/composables/useBackTarget'

const Page = { render: () => null }
const auth = { requiresAuth: true }

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', name: 'Login', component: Page },
      { path: '/welcome', name: 'Welcome', component: Page, meta: auth },
      { path: '/labs', name: 'MyLabs', component: Page, meta: auth },
      { path: '/my-machines', name: 'MyMachines', component: Page, meta: auth },
      { path: '/terminal-sessions', name: 'TerminalSessions', component: Page, meta: auth },
      { path: '/my-classes', name: 'MyClasses', component: Page, meta: auth },
      { path: '/lab-editor', name: 'ScenarioEditor', component: Page, meta: auth },
      { path: '/classes/:id/results', name: 'ClassResults', component: Page, meta: auth },
      { path: '/settings', name: 'Settings', component: Page, meta: auth },
      { path: '/terminal-session/:sessionId', name: 'TerminalSessionView', component: Page, meta: auth }
    ]
  })
}

function backLink(sources: Partial<BackTargetSources> = {}, locale = 'en') {
  let result!: ReturnType<typeof useBackTarget>
  const Host = defineComponent({
    setup() {
      result = useBackTarget({
        returnTo: ref(null),
        supervisorGroup: null,
        sessionId: 'sess-1',
        isLabRun: () => false,
        ...sources
      })
      return () => h('div')
    }
  })
  mount(Host, {
    global: {
      plugins: [
        makeRouter(),
        createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
      ]
    }
  })
  return { to: result.target.value, label: result.label.value }
}

function cameFrom(path: string | null) {
  window.history.replaceState(path ? { back: path } : null, '')
}

describe('useBackTarget', () => {
  beforeEach(() => cameFrom(null))

  it('leads back to My Labs and names it when the person came from there', () => {
    cameFrom('/labs?tab=done')
    expect(backLink()).toEqual({ to: '/labs?tab=done', label: 'Back to my labs' })
    expect(backLink({}, 'fr').label).toBe('Retour à mes labs')
  })

  it('names My Labs filtered to a class as the class', () => {
    cameFrom('/labs?class=g-1')
    expect(backLink()).toEqual({ to: '/labs?class=g-1', label: 'Back to class' })
    expect(backLink({}, 'fr').label).toBe('Retour à la classe')
  })

  it.each([
    ['/welcome', 'Back to home', "Retour à l'accueil"],
    ['/my-machines', 'Back to my machines', 'Retour à mes machines'],
    ['/terminal-sessions', 'Back to My Sessions', 'Retour aux sessions'],
    ['/my-classes', 'Back to my classes', 'Retour à mes classes'],
    ['/classes/g-1/results', 'Back to class', 'Retour à la classe'],
    ['/lab-editor?scenarioId=abc', 'Back to the editor', "Retour à l'éditeur"],
    ['/settings', 'Back', 'Retour']
  ])('names the page the person came from, %s', (path, en, fr) => {
    cameFrom(path)
    expect(backLink()).toEqual({ to: path, label: en })
    expect(backLink({}, 'fr').label).toBe(fr)
  })

  it('leads a lab run opened with no history to My Labs', () => {
    expect(backLink({ isLabRun: () => true })).toEqual({ to: { name: 'MyLabs' }, label: 'Back to my labs' })
  })

  it('leads a machine session opened with no history to My Sessions', () => {
    expect(backLink()).toEqual({ to: { name: 'TerminalSessions' }, label: 'Back to My Sessions' })
  })

  it.each(['/terminal-session/sess-0', '/login?redirect=/terminal-session/sess-1', 'https://evil.example/phish'])(
    'treats an origin of %s as no history', (path) => {
      cameFrom(path)
      expect(backLink({ isLabRun: () => true }).to).toEqual({ name: 'MyLabs' })
    })

  it('keeps returnTo and a supervisor\'s class ahead of the history', () => {
    cameFrom('/labs')
    expect(backLink({ returnTo: ref('/lab-editor?scenarioId=abc') })).toEqual({ to: '/lab-editor?scenarioId=abc', label: 'Back' })
    expect(backLink({ supervisorGroup: 'g-1' })).toEqual({ to: '/classes/g-1/live?focus=sess-1', label: 'Back to class' })
  })
})
