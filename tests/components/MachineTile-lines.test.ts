/** Every tile has the same lines, so all tiles have the same size; a line cut short keeps its full text as a tooltip. */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import MachineTile from '../../src/components/Terminal/MachineTile.vue'
import { createTestI18n } from '../helpers/entityModalHelper'

const mountTile = (props: Record<string, unknown>) =>
  mount(MachineTile, { props: { title: 'Serveur Debian · S', selected: false, ...props }, global: { plugins: [createTestI18n()] } })

describe('MachineTile lines', () => {
  it('keeps the full name and facts as tooltips of their one-line slots', () => {
    const tile = mountTile({ facts: 'Web · Debian 13 · S' })

    expect(tile.get('strong').attributes('title')).toBe('Serveur Debian · S')
    expect(tile.get('.labinux-machine-tile-facts').attributes('title')).toBe('Web · Debian 13 · S')
  })

  it('keeps every slot, even empty, so a blank system is as tall as a locked machine', () => {
    const blank = mountTile({})
    const locked = mountTile({ description: 'nginx', facts: 'Web', refusal: 'Your plan does not include this size.' })

    const slots = (tile: typeof blank) => tile.findAll('.labinux-machine-tile-text > *').map(el => el.classes()[0] ?? el.element.tagName)
    expect(slots(blank)).toEqual(slots(locked))
  })

  it('gives a blank system only its name and a one-line description, so all systems share a shorter size', () => {
    const system = mountTile({ title: 'ubuntu-24.04', description: 'Ubuntu 24.04 LTS (noble)', compact: true })

    expect(system.findAll('.labinux-machine-tile-text > *').map(el => el.classes()[0] ?? el.element.tagName))
      .toEqual(['STRONG', 'labinux-machine-tile-desc'])
    expect(system.get('.labinux-machine-tile-desc').attributes('title')).toBe('Ubuntu 24.04 LTS (noble)')
  })
})
