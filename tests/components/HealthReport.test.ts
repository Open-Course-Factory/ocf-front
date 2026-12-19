/**
 * The Rapport layout (board 460): a count of the problems by severity, then
 * one block per item and its findings. Inside a page's tab it drops its own
 * title and refresh button, which the page already has.
 */
import { describe, it, expect } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import HealthReport from '../../src/components/Admin/HealthReport.vue'

const messages = {
  fr: {
    report: {
      title: 'Santé des plans', subtitle: 'Ce qu\'un plan promet.', refresh: 'Vérifier à nouveau',
      allWell: 'Tout va bien.', allWellHint: 'Rien à signaler.', loadError: 'Impossible de lire le rapport.',
      blocking: 'Bloquant', warning: 'Avertissement', advisory: 'Bon à savoir',
      count: { blocking: '{n} problème bloquant | {n} problèmes bloquants', warning: '{n} avertissement | {n} avertissements' }
    }
  }
}

const items = [
  { id: 'p1', findings: [{ code: 'a', severity: 'blocking' }, { code: 'b', severity: 'warning' }] },
  { id: 'p2', findings: [{ code: 'c', severity: 'warning' }, { code: 'd', severity: 'advisory' }] }
]

function mountReport(props: Record<string, unknown> = {}) {
  return mount(HealthReport, {
    props: { i18nPrefix: 'report', load: async () => items, itemKey: (i: any) => i.id, ...props },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages, missingWarn: false, fallbackWarn: false })] }
  })
}

describe('HealthReport', () => {
  it('counts the problems by severity, in words, without the advisories', async () => {
    const wrapper = mountReport()
    await flushPromises()

    expect(wrapper.findAll('[data-testid="health-count"]').map(c => c.text()))
      .toEqual(['1 problème bloquant', '2 avertissements'])
  })

  it('drops its own title and refresh button inside a tab', async () => {
    const wrapper = mountReport({ bare: true })
    await flushPromises()

    expect(wrapper.find('h1').exists()).toBe(false)
    expect(wrapper.find('[data-testid="health-refresh"]').exists()).toBe(false)
    expect(wrapper.findAll('[data-testid="health-finding"]')).toHaveLength(4)
  })
})
