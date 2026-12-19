/**
 * The one password field of the sign-up, the new password and the forced
 * change (board 452, decision 5): the checklist ticks itself while the person
 * types, and after a click on the button the parts still missing turn red.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import NewPasswordFields from '../../src/components/Auth/NewPasswordFields.vue'

function mountFields(props: Record<string, unknown>) {
  return mount(NewPasswordFields, {
    props: { password: '', confirm: '', submitted: false, ...props },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })] }
  })
}

const ruleStates = (wrapper: ReturnType<typeof mountFields>) =>
  wrapper.findAll('[data-testid="password-rule"]').map(rule => rule.attributes('data-state'))

describe('NewPasswordFields', () => {
  it('ticks the parts of the rule the password already meets', () => {
    const wrapper = mountFields({ password: 'labinux2026' })

    expect(wrapper.findAll('[data-testid="password-rule"]').map(rule => rule.text())).toEqual([
      '8 caractères au moins, respecté',
      'une majuscule',
      'un chiffre, respecté'
    ])
    expect(ruleStates(wrapper)).toEqual(['met', 'pending', 'met'])
  })

  it('marks the missing parts after a click on the button', () => {
    const wrapper = mountFields({ password: 'labinux2026', confirm: 'labinux2025', submitted: true })

    expect(ruleStates(wrapper)).toEqual(['met', 'missing', 'met'])
    expect(wrapper.find('[data-testid="confirm-password-message"]').text()).toBe('Les deux mots de passe sont différents.')
  })

  it('says nothing about the confirmation before the click', () => {
    const wrapper = mountFields({ password: 'Labinux2026', confirm: 'Labinux' })

    expect(wrapper.find('[data-testid="confirm-password-message"]').text()).toBe('')
  })
})
