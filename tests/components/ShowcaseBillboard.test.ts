/**
 * The billboard the challenges and the welcome page share: a kicker, a big
 * title with its accent, a hook, room for actions, and a drawn terminal.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ShowcaseBillboard from '../../src/components/Showcase/ShowcaseBillboard.vue'

const board = (props: object = {}, slots: object = {}) =>
  mount(ShowcaseBillboard, { props: { kicker: 'Défi #3', title: 'Le titre.', accent: '10 minutes.', hook: 'Accroche', ...props }, slots })

describe('ShowcaseBillboard', () => {
  it('says its kicker, its title with its accent, and its hook', () => {
    const w = board()

    expect(w.get('.labinux-billboard-kicker').text()).toBe('Défi #3')
    expect(w.get('h2').text()).toBe('Le titre.10 minutes.')
    expect(w.get('.labinux-billboard-accent').text()).toBe('10 minutes.')
    expect(w.get('.labinux-billboard-hook').text()).toBe('Accroche')
  })

  it('puts its actions under the hook', () => {
    const w = board({}, { actions: '<button>Reprendre</button>' })

    expect(w.get('.labinux-billboard-actions button').text()).toBe('Reprendre')
  })

  it('comes in a compact size, and keeps its regular one otherwise', () => {
    expect(board().classes()).not.toContain('labinux-billboard--compact')
    expect(board({ size: 'compact' }).classes()).toContain('labinux-billboard--compact')
  })

  it('draws its terminal unless told not to, for a board that sits beside other content', () => {
    expect(board().find('.labinux-billboard-window').exists()).toBe(true)
    expect(board({ terminal: false }).find('.labinux-billboard-window').exists()).toBe(false)
  })

  it('shows a picture behind it when given one, and the drawn terminal otherwise', () => {
    expect(board().classes()).not.toContain('labinux-billboard--backdrop')

    const pictured = board({ backdropUrl: 'https://example.com/theme.png' })
    expect(pictured.classes()).toContain('labinux-billboard--backdrop')
    expect(pictured.attributes('style')).toContain('https://example.com/theme.png')
  })
})
