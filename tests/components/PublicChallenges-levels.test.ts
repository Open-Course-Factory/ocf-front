/**
 * The challenges list says which challenges have an expert level too.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const LEVELS = [{ level: 'discovery', step_count: 3, estimated_minutes: 10 }, { level: 'expert', step_count: 4, estimated_minutes: 20 }]
const card = (number: number, levels?: unknown) => ({ number, title_fr: `Défi ${number}`, title_en: '', hook_fr: '', hook_en: '', estimated_minutes: 10, og_image_url: '', publish_at: '2026-11-30T08:00:00Z', step_count: 3, levels })

vi.mock('../../src/services/domain/challenges/publicChallengeService', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../src/services/domain/challenges/publicChallengeService')>()
  return {
    ...real,
    publicChallengeService: {
      list: vi.fn(async () => ({ challenges: [card(3, LEVELS), card(2, LEVELS), card(1)], next_publish_at: null })),
      availability: vi.fn(async () => null)
    }
  }
})

import PublicChallenges from '../../src/components/Pages/PublicChallenges.vue'

async function openList() {
  const i18n = createI18n({ legacy: false, locale: 'fr', fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  const w = mount(PublicChallenges, {
    global: {
      plugins: [i18n],
      stubs: {
        'router-link': { template: '<a><slot /></a>' },
        PublicChallengeShell: { template: '<div><slot /></div>' },
        ChallengeSubscribeForm: true,
        InstanceBrand: true
      }
    }
  })
  await flushPromises()
  return w
}

describe('PublicChallenges levels', () => {
  it('names the level choice the newest challenge\'s button leads to', async () => {
    const w = await openList()
    expect(w.get('.labinux-challenges-go').text()).toBe('Choix du niveau')
  })

  it('shows the levels of a two-level challenge, and none on a one-level one', async () => {
    const cards = (await openList()).findAll('[data-testid="challenges-card"]')
    const badges = (i: number) => cards[i].findAll('[data-testid="challenge-level-badge"]').map(b => b.text())
    expect(badges(0)).toEqual(['Découverte', 'Expert'])
    expect(badges(1)).toEqual(['Découverte', 'Expert'])
    expect(badges(2)).toEqual([])
  })

  it('sends trainers and training organisations to the features, not to the prices', async () => {
    const band = (await openList()).get('[data-testid="challenges-trainers"]')
    expect(band.get('.labinux-challenges-trainers-cta').attributes('href')).toMatch(/\/produit$/)
    const orgs = band.get('[data-testid="challenges-trainers-orgs"]')
    expect(orgs.text()).toContain('organisme de formation')
    expect(orgs.get('a').attributes('href')).toMatch(/\/produit#organismes$/)
  })
})
