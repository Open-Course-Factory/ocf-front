/**
 * The lab preparation screen: one line per part saying what happens now, the
 * reason for the wait with the lab's usual time, and Retry when a part failed.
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
const brokenRouter: LabPreparationPart = { kind: 'machine', name: 'routeur', state: 'failed' }

const routing = (overrides: Partial<LabPreparation> = {}): LabPreparation => ({
  labTitle: 'Relier deux réseaux avec un routeur',
  elapsedSeconds: 18,
  estimateSeconds: 30,
  parts: [
    network,
    { kind: 'machine', name: 'poste', state: 'setup', elapsedSeconds: 12 },
    { kind: 'machine', name: 'routeur', state: 'copied' }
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
      'Switchs lan-a et lan-b créés',
      'Installation des outils du lab',
      'Machine déjà préparée'
    ])
    expect(w.text()).toContain('0:12')
  })

  it('leads each part with its kind, and marks the done, running and failed ones', () => {
    const w = mountPanel(routing({ parts: [network, { kind: 'system', state: 'loading', loadedMB: 3 }, brokenRouter] }))
    const parts = w.findAll('[data-testid="lab-preparation-part"]')
    const lucide = (part: (typeof parts)[number]) => part.findAll('svg').map(svg => svg.classes().find(c => c.startsWith('lucide-') && !c.endsWith('-icon')))

    expect(lucide(parts[0])).toEqual(['lucide-network', 'lucide-check'])
    expect(lucide(parts[1])).toEqual(['lucide-download', 'lucide-loader-circle'])
    expect(lucide(parts[2])).toEqual(['lucide-monitor'])
    expect(w.find('i').exists(), 'no FontAwesome icon left').toBe(false)
  })

  it('has a text for every state, in both languages', () => {
    const machine = { kind: 'machine' as const, name: 'm' }
    const parts: LabPreparationPart[] = [
      ...(['starting', 'ready'] as const).flatMap(state => [
        { kind: 'network' as const, state, switches: ['lan-a'] },
        { kind: 'network' as const, state, switches: ['lan-a', 'lan-b'] }
      ]),
      { kind: 'system', state: 'loading', loadedMB: 8 },
      ...(['ready', 'failed'] as const).map(state => ({ kind: 'system' as const, state })),
      ...(['waiting', 'starting', 'ready', 'copied', 'setup', 'failed', 'stopped'] as const).map(state => ({ ...machine, state })),
      { ...machine, state: 'plugging', switches: ['lan-a'] }
    ]
    for (const locale of ['fr', 'en'] as const) {
      for (const text of texts(mountPanel(routing({ parts }), locale))) {
        expect(text).toMatch(/^[A-Z].* /)
        expect(text).not.toMatch(/labPreparation|[{}]/)
      }
    }
  })

  it('says how much of Linux the browser has loaded', () => {
    const w = mountPanel(routing({ parts: [{ kind: 'system', state: 'loading', loadedMB: 8 }] }))
    expect(texts(w)).toEqual(['Chargement de Linux dans votre navigateur : 8 Mo'])
  })

  it('gives no amount before the browser has read any of Linux', () => {
    const w = mountPanel(routing({ parts: [{ kind: 'system', state: 'loading', loadedMB: 0 }] }))
    expect(texts(w)).toEqual(['Chargement de Linux dans votre navigateur'])
  })

  it('gives the reason for the wait and the usual time', () => {
    expect(why(mountPanel(routing(), 'en'))).toBe(
      'Why the wait? We are preparing real Linux machines, just for you. This lab usually takes about 30 s to prepare.')
  })

  it('says in plain French why the learner waits', () => {
    expect(why(mountPanel(routing()))).toBe(
      'Pourquoi cette attente ? Nous préparons de vraies machines Linux, rien que pour vous. La préparation de ce lab dure en général environ 30 s.')
  })

  it('speaks of one machine on a single-machine lab', () => {
    const parts: LabPreparationPart[] = [{ kind: 'machine', name: 'debian', state: 'starting' }]
    expect(why(mountPanel(routing({ parts })))).toContain('Nous préparons une vraie machine Linux, rien que pour vous.')
  })

  it('gives no time for a lab prepared for the first time', () => {
    expect(why(mountPanel(routing({ estimateSeconds: null })))).not.toMatch(/environ|habitude/)
  })

  it('says the lab is ready once every part is done', () => {
    expect(why(mountPanel(routing({ parts: [network] })))).toBe('Le lab est prêt.')
  })

  it('offers one Retry, for the whole lab, when several machines failed', async () => {
    const w = mountPanel(routing({ parts: [network, brokenRouter, { ...brokenRouter, name: 'fichiers' }] }))
    expect(why(w)).toBe('Cliquez sur "Réessayer" pour relancer la préparation de tout le lab.')
    const retries = w.findAll('[data-testid="lab-preparation-retry"]')
    expect(retries).toHaveLength(1)
    await retries[0].trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  // Retry alone loops when the browser lacks memory: another computer is the way out.
  it('points to a computer with more memory when a lab that runs in the browser failed', () => {
    const w = mountPanel(routing({ parts: [{ kind: 'system', state: 'ready' }, brokenRouter] }))
    expect(why(w)).toBe('Cliquez sur "Réessayer" pour relancer la préparation de tout le lab. Si l\'erreur revient, ouvrez le lab sur un ordinateur qui a plus de mémoire.')
  })

  it('announces the line whose state changed, not the ticking clock', async () => {
    const w = mountPanel(routing())
    await w.setProps({ preparation: routing({ elapsedSeconds: 19 }) })
    expect(announced(w)).toBe('')
    const parts = routing().parts
    parts[1] = { kind: 'machine', name: 'poste', state: 'ready' }
    await w.setProps({ preparation: routing({ parts }) })
    expect(announced(w)).toBe('poste : Machine prête. Le lab est prêt.')
  })
})

describe('ScenarioProvisioningOverlay with a preparation', () => {
  const mountOverlay = (preparation?: LabPreparation) =>
    mount(ScenarioProvisioningOverlay, { props: { preparation, cancellable: true }, global: { plugins: plugins('fr') } })

  it('shows the parts and passes Retry on', async () => {
    const w = mountOverlay(routing({ parts: [network, brokenRouter] }))
    expect(w.text()).not.toContain('Préparation de votre environnement')
    await w.find('[data-testid="lab-preparation-retry"]').trigger('click')
    expect(w.emitted('retry')).toHaveLength(1)
  })

  it('keeps the phase path for a run that reports no parts', () => {
    const w = mountOverlay()
    expect(w.text()).toContain('Préparation de votre environnement')
    expect(w.find('[data-testid="lab-preparation"]').exists()).toBe(false)
  })
})
