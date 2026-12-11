import { machineColor, machineTextColor, type ColoredMachine } from './labNetwork'

/** What the instructions need of a lab's machine. */
export interface NamedMachine extends ColoredMachine {
  name: string
}

/** The machine whose section an element of the instructions is in; none, the open one. */
export const machineOf = (element: Element) => element.closest<HTMLElement>('[data-machine]')?.dataset.machine

const TITLES = 'h1, h2, h3, h4, h5, h6'
const levelOf = (title: Element) => Number(title.tagName[1])

/**
 * The instructions of a lab of several machines, with a section for each title
 * that names exactly one of them in code: from the title to the next one of
 * the same level or higher. `data-machine` says where its commands are typed.
 *
 * Run it before the sanitiser: the html holds what the author wrote.
 */
export function withMachineSections(html: string, machines: NamedMachine[]): string {
  if (machines.length < 2) return html
  // A template's content loads and runs nothing.
  const page = document.createElement('template')
  page.innerHTML = html
  for (const title of page.content.querySelectorAll(TITLES)) {
    const names = [...title.querySelectorAll('code')].filter(code => machines.some(m => m.name === code.textContent))
    const machine = machines.find(m => m.name === names[0]?.textContent)
    if (machine && names.every(code => code.textContent === machine.name)) openSection(title, names, machine)
  }
  return page.innerHTML
}

function openSection(title: Element, names: Element[], machine: NamedMachine) {
  const section = document.createElement('section')
  section.className = 'labinux-machine-section'
  section.dataset.machine = machine.name
  section.style.setProperty('--machine-color', machineColor(machine))
  section.style.setProperty('--machine-text-color', machineTextColor(machine))
  // The same words in French and in English.
  section.setAttribute('role', 'group')
  section.setAttribute('aria-label', `Machine ${machine.name}`)
  title.before(section)
  let next: ChildNode | null = title
  do {
    const after: ChildNode | null = next.nextSibling
    section.append(next)
    next = after
  } while (next && !(next instanceof Element && next.matches(TITLES) && levelOf(next) <= levelOf(title)))

  for (const name of names) name.className = 'labinux-machine-name'
  const icon = document.createElement('i')
  icon.className = 'fas fa-desktop'
  icon.setAttribute('aria-hidden', 'true')
  title.prepend(icon)
}
