/**
 * The lab preparation screen: one line per part saying what happens now, the
 * reason for the wait with the lab's usual time, and Retry on a failed part.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LabPreparationPanel from '../../src/components/Terminal/LabPreparationPanel.vue'
import ScenarioProvisioningOverlay from '../../src/components/Terminal/ScenarioProvisioningOverlay.vue'
import type { LabPreparation, LabPreparationPart } from '../../src/utils/labPreparation'

const plugins = (locale: 'en' | 'fr') => [
  createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
]

function mountPanel(preparation: LabPreparation, locale: 'en' | 'fr' = 'fr') {
  return mount(LabPreparationPanel, { props: { preparation }, global: { plugins: plugins(locale) } })
}

const network: LabPreparationPart = { kind: 'network', state: 'ready', switches: ['lan-a', 'lan-b'] }
const brokenRouter: LabPreparationPart = { kind: 'machine', name: 'routeur', state: 'failed', failure: 'setup_failed' }

const routing = (overrides: Partial<LabPreparation> = {}): LabPreparation => ({
  labTitle: 'Relier deux réseaux avec un routeur',
  elapsedSeconds: 18,
  estimateSeconds: 30,
  parts: [
    network,
    { kind: 'machine', name: 'poste', state: 'setup', installer: 'apk', elapsedSeconds: 12 },
    { kind: 'machine', name: 'routeur', state: 'copied', preinstalled: 'FRR' }
  ],
  ...overrides
})

// Non-breaking spaces read as plain ones here; the product text keeps them.
const plain = (text: string) => text.replace(/ /g, ' ')
type Wrapper = ReturnType<typeof mountPanel>
const texts = (w: Wrapper) => w.findAll('[data-testid="lab-preparation-text"]').map(n => plain(n.text()))
const why = (w: Wrapper) => plain(w.find('[data-testid="lab-preparation-why"]').text())
const announced = (w: Wrapper) => plain(w.find('[role="status"]').text())

describe('LabPreparationPanel', () => {
  it('says what each part is doing, in French', () => {
    const w = mountPanel(routing())
    expect(w.find('h3').text()).toBe('Préparation du lab "Relier deux réseaux avec un routeur"')
    expect(texts(w)).toEqual([
      'Les switchs qui relient les machines sont créés : lan-a et lan-b.',
      'La machine a démarré. Elle installe les outils du lab avec apk.',
      'On a copié la machine depuis son modèle préparé. FRR y est déjà installé.'
    ])
    expect(w.text()).toContain('0:12')
  })

  it('has a sentence for every state, in both languages', () => {
    const progress = { done: 1, total: 2 }
    const machine = { kind: 'machine' as const, name: 'm' }
    const parts: LabPreparationPart[] = [
      ...(['waiting', 'starting', 'ready', 'failed'] as const).flatMap(state => [
        { kind: 'network' as const, state, switches: ['lan-a'] },
        { kind: 'network' as const, state, switches: ['lan-a', 'lan-b'] }
      ]),
      ...(['waiting', 'ready', 'failed'] as const).map(state => ({ kind: 'system' as const, state })),
      { kind: 'system', state: 'downloading', progress },
      ...(['waiting', 'starting', 'ready', 'copied', 'setup'] as const).map(state => ({ ...machine, state })),
      { ...machine, state: 'layers', progress },
      { ...machine, state: 'plugging', switches: ['lan-a'] },
      ...(['setup_failed', 'timeout', 'download_failed', 'unknown'] as const).map(failure => ({ ...machine, state: 'failed' as const, failure }))
    ]
    for (const locale of ['fr', 'en'] as const) {
      for (const text of texts(mountPanel(routing({ parts }), locale))) {
        expect(text).toMatch(/^[A-Z].* .*\.$/)
        expect(text).not.toMatch(/labPreparation|[{}]/)
      }
    }
  })

  it('gives the reason for the wait and the usual time', () => {
    expect(why(mountPanel(routing(), 'en'))).toBe(
      'Why the wait? Each machine is a real Linux system. We set them up for you before the first step. This lab usually takes about 30 s to prepare.')
  })

  it('speaks of one machine on a single-machine lab', () => {
    const parts: LabPreparationPart[] = [{ kind: 'machine', name: 'debian', state: 'starting' }]
    expect(why(mountPanel(routing({ parts })))).toContain('La machine du lab est un vrai Linux.')
  })

  it('gives no time for a lab prepared for the first time', () => {
    expect(why(mountPanel(routing({ estimateSeconds: null })))).not.toMatch(/environ|habitude/)
  })

  it('says the lab is ready once every part is done', () => {
    expect(why(mountPanel(routing({ parts: [network] })))).toBe('Le lab est prêt. Vous pouvez commencer la première étape.')
  })

  it('offers Retry on a failed part, the system download included', async () => {
    const system: LabPreparationPart = { kind: 'system', state: 'failed' }
    const w = mountPanel(routing({ parts: [system, network, brokenRouter] }))
    const retries = w.findAll('[data-testid="lab-preparation-retry"]')
    expect(retries.map(b => b.attributes('aria-label'))).toEqual(['Réessayer (Système)', 'Réessayer (routeur)'])
    await retries[1].trigger('click')
    expect(w.emitted('retry')).toEqual([[brokenRouter]])
  })

  it('announces the line whose state changed, not the ticking clock', async () => {
    const w = mountPanel(routing())
    await w.setProps({ preparation: routing({ elapsedSeconds: 19 }) })
    expect(announced(w)).toBe('')
    const parts = routing().parts
    parts[1] = { kind: 'machine', name: 'poste', state: 'ready' }
    await w.setProps({ preparation: routing({ parts }) })
    expect(announced(w)).toBe('poste : La machine est prête. Le lab est prêt. Vous pouvez commencer la première étape.')
  })
})

describe('ScenarioProvisioningOverlay with a preparation', () => {
  const mountOverlay = (preparation?: LabPreparation) =>
    mount(ScenarioProvisioningOverlay, { props: { preparation, cancellable: true }, global: { plugins: plugins('fr') } })

  it('shows the parts and passes Retry on', async () => {
    const w = mountOverlay(routing({ parts: [network, brokenRouter] }))
    expect(w.text()).not.toContain('Préparation de votre environnement')
    await w.find('[data-testid="lab-preparation-retry"]').trigger('click')
    expect(w.emitted('retry')).toEqual([[brokenRouter]])
  })

  it('keeps the phase path for a run that reports no parts', () => {
    const w = mountOverlay()
    expect(w.text()).toContain('Préparation de votre environnement')
    expect(w.find('[data-testid="lab-preparation"]').exists()).toBe(false)
  })
})
