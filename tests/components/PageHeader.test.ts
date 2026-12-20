/**
 * The top of a page: its name, and on the main pages a short promise in the
 * look of the welcome page, with the page's actions beside.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PageHeader from '../../src/components/Common/PageHeader.vue'

describe('PageHeader', () => {
  it('names the page in its one heading, then says its promise with the accent', () => {
    const w = mount(PageHeader, {
      props: { title: 'Mes labs', promise: 'Tous vos labs,', accent: 'au même endroit.', intro: 'Reprenez où vous en étiez.' },
      slots: { default: '<button>Importer</button>' }
    })

    expect(w.findAll('h1').map(h => h.text())).toEqual(['Mes labs'])
    expect(w.get('.labinux-promise-title').text()).toBe('Tous vos labs, au même endroit.')
    expect(w.get('.labinux-promise-accent').text()).toBe('au même endroit.')
    expect(w.text()).toContain('Reprenez où vous en étiez.')
    expect(w.get('button').text()).toBe('Importer')
  })

  it('stays a plain title without a promise', () => {
    const w = mount(PageHeader, { props: { title: 'Sécurité' } })

    expect(w.get('h1').text()).toBe('Sécurité')
    expect(w.find('.labinux-promise-title').exists()).toBe(false)
  })
})
