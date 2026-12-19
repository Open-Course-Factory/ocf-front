/** A class's state as a pill (board 457): À venir, En cours, Terminée, Archivée. */
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import ClassPhasePill from '../../src/components/Organizations/ClassPhasePill.vue'

const mountPill = (group: Record<string, unknown>) => mount(ClassPhasePill, {
  props: { group: group as never },
  global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] },
})

describe('ClassPhasePill', () => {
  afterEach(() => { vi.useRealTimers() })

  it.each([
    [{ course_days: ['2027-01-05'] }, 'À venir', 'is-info'],
    [{ course_days: ['2026-12-19'] }, 'En cours', 'is-success'],
    [{ course_days: ['2026-12-01'] }, 'Terminée', ''],
    [{ archived_at: '2026-12-05T00:00:00Z' }, 'Archivée', ''],
  ])('names the state of %o', (group, label, tone) => {
    vi.useFakeTimers({ now: new Date('2026-12-19T12:00:00Z') })
    const pill = mountPill(group).get('.labinux-pill')

    expect(pill.text()).toBe(label)
    if (tone) expect(pill.classes()).toContain(tone)
  })
})
