/**
 * The poster the challenges and the welcome page share: coloured art with a
 * tag and a title, then a foot that says what a click does.
 */
import { describe, it, expect, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ShowcasePoster from '../../src/components/Showcase/ShowcasePoster.vue'
import { posterPalette } from '../../src/components/Showcase/posterPalette'

const RouterLink = { props: ['to'], template: '<a :href="to"><slot /></a>' }
const poster = (props: object, slots: object = {}) =>
  mount(ShowcasePoster, {
    props: { seed: 3, tag: '#3', title: 'Le titre', ...props },
    slots,
    global: { stubs: { 'router-link': RouterLink }, plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
  })

// jsdom lays nothing out: a description longer than its two lines is said so here.
function descriptionsOverflow(overflow: boolean) {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(overflow ? 80 : 40)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(40)
}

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

  it('keeps its call to action apart, at the foot\'s end, so the actions of a row line up', () => {
    const w = poster({ size: 'compact' }, { foot: '<span class="note">Terminé</span>', cta: '<button>Refaire le lab</button>' })

    expect(w.get('.labinux-poster-foot > .labinux-poster-action:last-child button').text()).toBe('Refaire le lab')
    expect(w.find('.labinux-poster-action .note').exists()).toBe(false)
  })

  it('takes its colours from its seed', () => {
    expect(poster({ seed: 3 }).get('.labinux-poster-art').attributes('style')).toContain(posterPalette(3).bg)
  })
})

describe('ShowcasePoster description', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows its description in two lines, and the whole of it in place when asked', async () => {
    descriptionsOverflow(true)
    const w = poster({ description: 'Un long texte' })
    await flushPromises()

    expect(w.get('.labinux-poster-description').text()).toBe('Un long texte')
    expect(w.find('.labinux-poster-full').exists()).toBe(false)

    await w.get('[data-testid="poster-more"]').trigger('click')
    expect(w.get('.labinux-poster-full').text()).toContain('Un long texte')

    await w.get('[data-testid="poster-less"]').trigger('click')
    expect(w.find('.labinux-poster-full').exists()).toBe(false)
  })

  it('offers no more when the description fits', async () => {
    descriptionsOverflow(false)
    const w = poster({ description: 'Court' })
    await flushPromises()

    expect(w.find('[data-testid="poster-more"]').exists()).toBe(false)
  })

  it('puts no button in a poster that is a link: the whole text is in its tooltip', async () => {
    descriptionsOverflow(true)
    const w = poster({ description: 'Un long texte', to: '/labs' })
    await flushPromises()

    expect(w.find('button').exists()).toBe(false)
    expect(w.get('.labinux-poster-description').attributes('title')).toBe('Un long texte')
  })
})

describe('posterPalette', () => {
  it('gives a lab id always the same colours, and different ids different ones', () => {
    expect(posterPalette('lab-a')).toEqual(posterPalette('lab-a'))
    const ids = ['lab-a', 'lab-b', 'lab-c', 'lab-d', 'lab-e']
    expect(new Set(ids.map(id => posterPalette(id).bg)).size).toBeGreaterThan(1)
  })
})
