/** Why a size or an option cannot be chosen, as a sentence a member reads. */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { createTestI18n } from '../helpers/entityModalHelper'
import { liftedByPlan, useSessionOptionReason } from '../../src/composables/useSessionOptionReason'

function reasonsIn(locale: 'en' | 'fr', reasons: string[]): string[] {
  const i18n = createTestI18n()
  i18n.global.locale.value = locale
  let texts: string[] = []
  mount(defineComponent({
    setup() {
      const { reasonText } = useSessionOptionReason()
      texts = reasons.map(reasonText)
      return () => h('div')
    }
  }), { global: { plugins: [i18n] } })
  return texts
}

const CODES = ['plan_limit', 'min_size', 'plan_disabled', 'not_supported', 'size_too_small']

describe('useSessionOptionReason', () => {
  it('says each reason as a sentence', () => {
    expect(reasonsIn('en', CODES)).toEqual([
      'Your plan does not include this size.',
      'This system needs a larger size.',
      'Your plan does not include this option.',
      'This system does not offer this option.',
      'This option needs a larger size.'
    ])
  })

  it('tells a free account that its labs run in the browser and this machine needs our servers', () => {
    expect(reasonsIn('fr', ['needs_paid_plan'])).toEqual(['Votre offre gratuite fait tourner les labs dans votre navigateur. Cette machine a besoin de nos serveurs.'])
    expect(reasonsIn('en', ['needs_paid_plan'])).toEqual(['Your free plan runs labs in your browser. This machine needs our servers.'])
    expect(liftedByPlan('needs_paid_plan')).toBe(true)
  })

  it('says "offre", never "plan" or "forfait", in French', () => {
    expect(reasonsIn('fr', CODES)).toEqual([
      'Votre offre ne comprend pas cette taille.',
      'Ce système demande une taille plus grande.',
      'Votre offre ne comprend pas cette option.',
      'Ce système ne propose pas cette option.',
      'Cette option demande une taille plus grande.'
    ])
  })
})
