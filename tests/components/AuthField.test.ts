/**
 * A field of the sign-in and account pages (board 452, decision 4): the line
 * under the field says what it expects, and an error takes that line's place.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AuthField from '../../src/components/Auth/AuthField.vue'

function mountField(props: Record<string, unknown>) {
  return mount(AuthField, {
    props: { id: 'email', label: 'Adresse mail', modelValue: '', testid: 'email', ...props },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', missingWarn: false, fallbackWarn: false })] }
  })
}

describe('AuthField', () => {
  it('says under the field what it expects', () => {
    const wrapper = mountField({ hint: 'Labinux y envoie le lien de vérification.' })

    expect(wrapper.find('label').attributes('for')).toBe('email')
    expect(wrapper.find('[data-testid="email-message"]').text()).toBe('Labinux y envoie le lien de vérification.')
    expect(wrapper.find('input').attributes('aria-invalid')).toBeUndefined()
  })

  it('puts the error in place of that line', () => {
    const wrapper = mountField({ hint: 'Labinux y envoie le lien.', error: "Cette adresse mail n'est pas valide." })

    const message = wrapper.find('[data-testid="email-message"]')
    expect(message.text()).toBe("Cette adresse mail n'est pas valide.")
    expect(wrapper.find('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.find('input').attributes('aria-describedby')).toBe(message.attributes('id'))
  })

  it('shows and hides a password', async () => {
    const wrapper = mountField({ type: 'password', reveal: true })
    const toggle = wrapper.find('[data-testid="email-toggle"]')

    expect(toggle.attributes('aria-label')).toBe('Afficher le mot de passe')
    await toggle.trigger('click')
    expect(wrapper.find('input').attributes('type')).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('Masquer le mot de passe')
  })

  it('hands what is typed to its owner', async () => {
    const wrapper = mountField({})

    await wrapper.find('input').setValue('claire@exemple.fr')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['claire@exemple.fr'])
  })
})
