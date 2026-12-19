/**
 * A title of a step that names one of the lab's machines in code opens that
 * machine's section, down to the next title of the same level or higher.
 */
import { describe, it, expect } from 'vitest'
import { renderStepMarkdown } from '../../src/utils/killercodaMarkdown'

const machines = [{ name: 'poste', order: 0 }, { name: 'routeur', order: 1 }, { name: 'fichiers', order: 2 }]

function render(text: string, lab = machines): HTMLElement {
  const root = document.createElement('div')
  // happy-dom makes the sanitiser unwrap the first element, as no browser does:
  // a line comes before what is tested.
  root.innerHTML = renderStepMarkdown(`Intro.\n\n${text}`, 'Step', lab)
  return root
}
const sections = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('.labinux-machine-section')]
const summary = (root: HTMLElement) => sections(root).map(s => `${s.dataset.machine}: ${[...s.children].map(c => c.textContent!.trim()).join(' | ')}`)

describe('the sections of a step, one per machine', () => {
  it('runs from a title naming a machine to the next title of the same level or higher', () => {
    const root = render('## À faire\n\nAvant.\n\n### Sur `routeur`\n\nUn.\n\n#### Détail\n\nDeux.\n\n### Sur `fichiers`\n\nTrois.\n\n## Vérifier\n\nAprès.')
    expect(summary(root)).toEqual(['routeur: Sur routeur | Un. | Détail | Deux.', 'fichiers: Sur fichiers | Trois.'])
    expect([...root.children].map(c => c.tagName)).toEqual(['H2', 'P', 'SECTION', 'SECTION', 'H2', 'P'])
  })

  it('says the machine with a colour, an icon and a label', () => {
    const [section] = sections(render('### Sur `routeur`\n\nUn.'))
    expect(section.style.getPropertyValue('--machine-color')).toBe('var(--color-info)')
    expect(section.style.getPropertyValue('--machine-text-color')).toContain('color-mix')
    expect(section.getAttribute('aria-label')).toBe('Machine routeur')
    const icon = section.querySelector('h3 > svg.lucide-monitor')!
    expect(icon.getAttribute('aria-hidden')).toBe('true')
    expect(icon.children.length, 'the sanitiser keeps the drawing').toBeGreaterThan(0)
    expect(section.querySelector('.labinux-machine-name')!.textContent).toBe('routeur')
  })

  it('takes the colour the author chose for the machine', () => {
    const [section] = sections(render('### Sur `routeur`\n\nUn.', [machines[0], { ...machines[1], color: 'coral' }]))
    expect(section.style.getPropertyValue('--machine-color')).toBe('var(--color-accent-coral)')
  })

  it.each([
    ['names no machine', '### Sur le routeur\n\nUn.'],
    ['names something else in code', '### La commande `ip`\n\nUn.'],
    ['names two machines', '### De `poste` à `routeur`\n\nUn.'],
    ['names a machine in its text only', 'Passez sur `routeur`.']
  ])('changes nothing where a title %s', (_, text) => {
    expect(render(text).innerHTML).toBe(render(text, []).innerHTML)
  })

  it('changes nothing in a lab of one machine', () => {
    expect(sections(render('### Sur `poste`\n\nUn.', machines.slice(0, 1)))).toEqual([])
  })

  it('puts a deeper title naming another machine in a section of its own', () => {
    const root = render('## Sur `routeur`\n\n`ip a`{{exec}}\n\n### Puis sur `fichiers`\n\n`ip b`{{exec}}')
    const machineOf = (text: string) => [...root.querySelectorAll('.exec-command')].find(c => c.textContent === text)!.closest<HTMLElement>('[data-machine]')!.dataset.machine
    expect([machineOf('ip a'), machineOf('ip b')]).toEqual(['routeur', 'fichiers'])
  })

  it('puts nothing of the title in the section\'s attributes', () => {
    const [section] = sections(render('### Sur `routeur` " onclick="alert(1)\n\nUn.'))
    expect(section.getAttributeNames().sort()).toEqual(['aria-label', 'class', 'data-machine', 'role', 'style'])
    expect(section.dataset.machine).toBe('routeur')
    expect(section.getAttribute('style')).not.toContain('alert')
  })
})
