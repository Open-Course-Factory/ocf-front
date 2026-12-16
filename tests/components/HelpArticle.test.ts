/**
 * The frame every help page shares (HelpArticle.dc.html): the breadcrumb is the
 * only way back, and the aside lists the page's own h2 sections and the other
 * pages of its section, from the real registry.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import { defineComponent, h } from 'vue'

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ isEnabled: () => true })
}))

import i18n from '../../src/i18n'
import HelpArticle from '../../src/components/Pages/Help/HelpArticle.vue'
import { registerAllHelp } from '../../src/help'

const Page = defineComponent({
  render: () => h(HelpArticle, { title: 'Premiers pas avec les labs', intro: 'Un lab est un exercice guidé.' }, () => [
    h('section', [h('h2', 'Le catalogue Labs'), h('p', '…')]),
    h('section', [h('h2', 'Lancer'), h('p', '…')])
  ])
})

async function mountArticle(at = '/help/labs/getting-started') {
  i18n.global.locale.value = 'fr'
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: { template: '<div />' } }] })
  await router.push(at)
  const wrapper = mount(Page, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return wrapper
}

const texts = (wrapper: Awaited<ReturnType<typeof mountArticle>>, selector: string) =>
  wrapper.findAll(selector).map(node => node.text())

beforeEach(() => {
  setActivePinia(createPinia())
  registerAllHelp()
})

describe('HelpArticle', () => {
  it('lists the page\'s sections under "Sur cette page", each linking to its heading', async () => {
    const article = await mountArticle()

    const toc = article.findAll('[data-testid="help-toc"] a')
    expect(toc.map(a => a.text())).toEqual(['Le catalogue Labs', 'Lancer'])
    const target = article.find(toc[1].attributes('href')!)
    expect(target.text()).toBe('Lancer')
  })

  it('leads back through the breadcrumb only: Aide, then the page\'s section', async () => {
    const article = await mountArticle()

    const crumbs = article.get('nav[aria-label="Fil d\'Ariane"]')
    expect(crumbs.findAll('a').map(a => [a.text(), a.attributes('href')])).toEqual([['Aide', '/help'], ['Labs', '/help']])
    expect(crumbs.get('[aria-current="page"]').text()).toBe('Premiers pas avec les labs')
    expect(article.findAll('a').filter(a => /retour/i.test(a.text()))).toHaveLength(0)
  })

  it('lists the other pages of its section beside it', async () => {
    const article = await mountArticle()

    expect(texts(article, '[data-testid="help-siblings"] h2')).toEqual(['Dans la rubrique Labs'])
    expect(article.findAll('[data-testid="help-siblings"] a').map(a => a.attributes('href')))
      .toEqual([
        '/help/labs/creation', '/help/labs/browser-machines',
        '/help/labs/several-machines', '/help/labs/several-machines-creation', '/help/labs/machine-templates'
      ])
  })

  it('keeps a visitor inside the public help', async () => {
    const article = await mountArticle('/help-public/labs/getting-started')

    const hrefs = article.findAll('a[href^="/"]').map(a => a.attributes('href'))
    expect(hrefs.every(href => href!.startsWith('/help-public'))).toBe(true)
  })
})
