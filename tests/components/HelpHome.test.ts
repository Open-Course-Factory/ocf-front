/**
 * The help home, as the help board draws it: a search over the registry's
 * titles and descriptions, three reading paths, and every page at once.
 * The registry is the real one; only the feature flags are stubbed (all on).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('../../src/composables/useFeatureFlags', () => ({
  useFeatureFlags: () => ({ isEnabled: () => true })
}))
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ isAuthenticated: false }) }))

import i18n from '../../src/i18n'
import Help from '../../src/components/Pages/Help.vue'
import { registerAllHelp } from '../../src/help'

async function mountHelp({ at = '/help', locale = 'fr' } = {}) {
  i18n.global.locale.value = locale as 'en' | 'fr'
  const page = { template: '<div />' }
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/:any(.*)*', component: page }] })
  await router.push(at)
  const wrapper = mount(Help, { global: { plugins: [router, i18n] }, attachTo: document.body })
  await flushPromises()
  return wrapper
}

type Wrapper = Awaited<ReturnType<typeof mountHelp>>
const pageTitles = (wrapper: Wrapper) => wrapper.findAll('[data-testid="help-page-link"]').map(a => a.text())
const search = async (wrapper: Wrapper, query: string) => {
  await wrapper.get('input[type="search"]').setValue(query)
}

beforeEach(() => {
  setActivePinia(createPinia())
  registerAllHelp()
  document.body.innerHTML = ''
})

describe('the help search', () => {
  it('keeps the pages whose title or description holds the words, whatever the accents', async () => {
    const help = await mountHelp()

    await search(help, 'depannage')

    expect(pageTitles(help)).toEqual(['Dépannage'])
    expect(help.get('[role="status"]').text()).toBe('1 page trouvée')
  })

  it('says nothing matched, and gives every page back when the search is cleared', async () => {
    const help = await mountHelp()
    const everyPage = pageTitles(help)

    await search(help, 'xylophone')

    expect(pageTitles(help)).toEqual([])
    expect(help.text()).toContain('Aucune page ne parle de "xylophone"')
    await help.findAll('button').find(b => b.text() === 'Effacer la recherche')!.trigger('click')

    expect(everyPage).not.toEqual([])
    expect(pageTitles(help)).toEqual(everyPage)
    expect((help.get('input[type="search"]').element as HTMLInputElement).value).toBe('')
  })
})

describe('where to start', () => {
  it('offers three reading paths, one per role, each a numbered list of pages', async () => {
    const help = await mountHelp({ locale: 'en' })

    const paths = help.findAll('[data-testid="help-path"]').map(path => ({
      who: path.get('h3').text(),
      pages: path.findAll('a').map(a => a.attributes('href'))
    }))

    expect(paths).toEqual([
      { who: 'You take labs', pages: ['/help/labs/getting-started', '/help/terminals/getting-started', '/help/terminals/troubleshooting'] },
      { who: 'You teach a class', pages: ['/help/classes/overview', '/help/classes/members', '/help/classes/labs', '/help/classes/live'] },
      { who: 'You run an organisation', pages: ['/help/organizations/overview', '/help/organizations/bulk-import', '/help/licenses/bulk-purchase', '/help/account/subscription'] }
    ])
  })

  it('makes way for the results while searching', async () => {
    const help = await mountHelp()

    await search(help, 'classe')

    expect(help.find('[data-testid="help-path"]').exists()).toBe(false)
  })
})

describe('the help for a visitor without an account', () => {
  it('says the pages need no account, and keeps every link inside the public help', async () => {
    const help = await mountHelp({ at: '/help-public' })

    expect(help.text()).toContain('Ces pages se lisent sans compte.')
    const hrefs = help.findAll('a[href^="/"]').map(a => a.attributes('href'))
    expect(hrefs.length).toBeGreaterThan(26)
    expect(hrefs.every(href => href!.startsWith('/help-public/'))).toBe(true)
  })

  it('has no visitor note for a signed-in reader', async () => {
    const help = await mountHelp()

    expect(help.text()).not.toContain('Ces pages se lisent sans compte.')
  })
})

describe('the contact line', () => {
  it('gives the address to write to', async () => {
    const help = await mountHelp()

    expect(help.find('a[href^="mailto:"]').exists()).toBe(true)
    expect(help.text()).toContain('Vous ne trouvez pas la réponse ? Écrivez-nous à')
  })
})
