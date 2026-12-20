/**
 * The poster the challenges and the welcome page share: coloured art with a
 * tag and a title, then a foot that says what a click does.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ShowcasePoster from '../../src/components/Showcase/ShowcasePoster.vue'
import { posterPalette } from '../../src/components/Showcase/posterPalette'

const RouterLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const poster = (props: object, slots: object = {}) =>
  mount(ShowcasePoster, { props: { seed: 3, tag: '#3', title: 'Le titre', ...props }, slots, global: { stubs: { 'router-link': RouterLink } } })

describe('ShowcasePoster', () => {
  it('shows its tag, its title and its call to action, and leads where it says', () => {
    const w = poster({ to: '/challenges/3', cta: 'Jouer' })

    expect(w.get('a').attributes('href')).toBe('/challenges/3')
    expect(w.get('.labinux-poster-tag').text()).toBe('#3')
    expect(w.get('.labinux-poster-title').text()).toBe('Le titre')
    expect(w.get('.labinux-poster-cta').text()).toBe('Jouer ›')
  })

  it('is no link without a destination, so its foot can hold a button', () => {
    const w = poster({}, { cta: '<button>Commencer</button>' })

    expect(w.find('a').exists()).toBe(false)
    expect(w.get('.labinux-poster-foot button').text()).toBe('Commencer')
  })

  it('comes in a compact size, and keeps its regular one otherwise', () => {
    expect(poster({}).classes()).not.toContain('labinux-poster--compact')
    expect(poster({ size: 'compact' }).classes()).toContain('labinux-poster--compact')
  })

  it('takes its colours from its seed', () => {
    expect(poster({ seed: 3 }).get('.labinux-poster-art').attributes('style')).toContain(posterPalette(3).bg)
  })
})

describe('posterPalette', () => {
  it('gives a lab id always the same colours, and different ids different ones', () => {
    expect(posterPalette('lab-a')).toEqual(posterPalette('lab-a'))
    const ids = ['lab-a', 'lab-b', 'lab-c', 'lab-d', 'lab-e']
    expect(new Set(ids.map(id => posterPalette(id).bg)).size).toBeGreaterThan(1)
  })
})
