/**
 * The headings of the showcase pages: the promise at the top, and each section
 * with its title, its sub line and its row of posters.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ShowcasePromise from '../../src/components/Showcase/ShowcasePromise.vue'
import ShowcaseSection from '../../src/components/Showcase/ShowcaseSection.vue'

describe('ShowcasePromise', () => {
  it('says the promise with its accent, then its sub line', () => {
    const w = mount(ShowcasePromise, { props: { title: 'Apprendre Linux', accent: 'dans un vrai terminal.', sub: 'Rien à installer.' } })

    expect(w.get('h1').text()).toBe('Apprendre Linux dans un vrai terminal.')
    expect(w.get('.labinux-promise-accent').text()).toBe('dans un vrai terminal.')
    expect(w.get('.labinux-promise-sub').text()).toBe('Rien à installer.')
  })
})

describe('ShowcaseSection', () => {
  it('titles its posters, and lays them in a row', () => {
    const w = mount(ShowcaseSection, { props: { title: 'Les défis précédents', sub: 'Tous rejouables.' }, slots: { posters: '<a class="poster">1</a><a class="poster">2</a>' } })

    expect(w.get('h2').text()).toBe('Les défis précédents')
    expect(w.get('.labinux-section-sub').text()).toBe('Tous rejouables.')
    expect(w.findAll('.labinux-section-posters .poster')).toHaveLength(2)
  })

  it('leaves out the row when it has no posters', () => {
    const w = mount(ShowcaseSection, { props: { title: 'Comment ça marche' }, slots: { default: '<ol />' } })

    expect(w.find('.labinux-section-posters').exists()).toBe(false)
    expect(w.find('.labinux-section-sub').exists()).toBe(false)
    expect(w.find('ol').exists()).toBe(true)
  })
})
