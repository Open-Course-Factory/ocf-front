import { describe, it, expect, afterEach } from 'vitest'
import i18n from '../../src/i18n'
import { organizationDescription, organizationName } from '../../src/utils/organizationName'

// ocf-core stores the personal organization's name in English, for good.
describe('organizationName', () => {
  afterEach(() => { i18n.global.locale.value = 'en' as never })

  it('translates the name the server gave, and keeps the person\'s', () => {
    i18n.global.locale.value = 'fr' as never

    expect(organizationName({ display_name: 'Alex Martin - Personal Organization' })).toBe('Alex Martin - Organisation personnelle')
    expect(organizationDescription({ description: 'Your personal workspace' })).toBe('Votre espace personnel')
  })

  it('leaves a typed name alone, and falls back on the technical one', () => {
    i18n.global.locale.value = 'fr' as never

    expect(organizationName({ display_name: 'Atelier réseau' })).toBe('Atelier réseau')
    expect(organizationName({ name: 'atelier' })).toBe('atelier')
    expect(organizationName(undefined)).toBe('')
  })
})
