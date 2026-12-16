/**
 * A screenshot in a help page (the board's framed figure): the picture in the
 * reader's language, what it shows written under it, and a link that opens it
 * at full size, named for a screen reader.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import i18n from '../../src/i18n'
import HelpScreenshot from '../../src/components/Pages/Help/HelpScreenshot.vue'

describe('HelpScreenshot', () => {
  it('frames the picture, captions it, and opens it at full size', () => {
    i18n.global.locale.value = 'fr'
    const shot = mount(HelpScreenshot, { props: { name: 'learner-scenarios', caption: 'Le catalogue.' }, global: { plugins: [i18n] } })

    expect(shot.get('img').attributes('src')).toBe('/help/screenshots/fr/learner-scenarios.png')
    expect(shot.get('figcaption').text()).toBe('Le catalogue.')
    expect(shot.get('a').attributes('aria-label')).toBe("Agrandir la capture d'écran")
  })
})
