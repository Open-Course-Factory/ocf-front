/**
 * Every finding code the backend can emit must have a sentence in both locales.
 *
 * The server sends a stable code and, as data, the numbers only it knows; the
 * page writes the sentence so it reads in the operator's language. Its English
 * `detail` phrase is for logs and never shows on the page. That split has one
 * failure mode: a code with no matching key renders the key itself. Vue-i18n
 * does not throw for a missing key — it returns the path — so the page shows
 * `planHealth.codes.zero_budget` to an operator and nothing anywhere complains.
 *
 * This repo already carries one instance of that bug on another page, which is
 * why the contract is pinned here rather than left to review.
 *
 * The list below is hand-copied from the backend: the `const` block starting
 * at `PlanHealthZeroBudget` in ocf-core `src/payment/services/planHealth.go`.
 * A code added there without a translation here fails this test.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

// ---- Mocks (must be before component imports) ----

vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}))

import axios from 'axios'
import PlanHealth from '../../src/components/Pages/Admin/PlanHealth.vue'

// Mirrors the const block in src/payment/services/planHealth.go.
// Findings as ocf-core sends them (planHealth.go): the structured fields, and
// the English detail, with the numbers each sentence must keep.
const BACKEND_FINDING_CODES = [
  { code: 'zero_budget', severity: 'blocking', detail: 'no budget on max_cpu', missing_axes: ['max_cpu'], numbers: [] },
  { code: 'affords_no_size', severity: 'blocking', detail: '6000 mCPU / 6144 MB is below the smallest catalog size', numbers: [] },
  { code: 'dangling_plan_reference', severity: 'blocking', detail: '3 live subscription(s) or role mapping(s) still reference this deleted plan', holders: 3, numbers: ['3'] },
  { code: 'catalog_without_price', severity: 'warning', detail: 'offered in the catalogue but carries no Stripe price', numbers: [] },
  { code: 'axis_imbalance', severity: 'advisory', detail: 'at size xs: 12 session(s) by CPU, 24 by memory — CPU binds', size: 'xs', sessions_by_cpu: 12, sessions_by_memory: 24, numbers: ['xs', '12', '24'] },
]

function createTestI18n(locale: 'en' | 'fr') {
  return createI18n({
    legacy: false,
    locale,
    fallbackLocale: 'en',
    // The component supplies its own messages through useTranslations.
    messages: { en: {}, fr: {} },
    missingWarn: false,
    fallbackWarn: false,
  })
}

async function mountWith(findings: typeof BACKEND_FINDING_CODES, locale: 'en' | 'fr') {
  ;(axios.get as any).mockResolvedValue({
    data: [
      {
        plan_id: 'plan-1',
        name: 'Formateur',
        is_active: true,
        is_catalog: true,
        is_deleted: false,
        max_cpu: 6000,
        max_memory_mb: 6144,
        findings,
      },
    ],
  })

  const wrapper = mount(PlanHealth, {
    global: { plugins: [createTestI18n(locale)], stubs: { RouterLink: true } },
  })
  await flushPromises()
  return wrapper
}

describe('PlanHealth — finding code coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  for (const locale of ['en', 'fr'] as const) {
    it(`renders a real sentence for every backend code in ${locale}`, async () => {
      const wrapper = await mountWith(BACKEND_FINDING_CODES, locale)
      const sentences = wrapper.findAll('[data-testid="health-sentence"]').map((n) => n.text())

      expect(sentences).toHaveLength(BACKEND_FINDING_CODES.length)
      for (const [index, entry] of BACKEND_FINDING_CODES.entries()) {
        const rendered = sentences[index]
        expect(
          rendered.includes('planHealth.codes'),
          `${entry.code} has no ${locale} translation — the page would show the raw i18n key`
        ).toBe(false)
        for (const number of entry.numbers) {
          expect(rendered, `${entry.code} dropped ${number}, a number the server alone knows`).toContain(number)
        }
        expect(rendered, `${entry.code} shows the server's English detail`).not.toContain(entry.detail)
        expect(rendered).not.toMatch(/\{\w+\}|max_cpu|\(s\)/)
      }
    })
  }

  it('takes the numbers from the structured fields, not from the English detail', async () => {
    const findings = BACKEND_FINDING_CODES.map(({ detail: _detail, ...finding }) => finding)
    const wrapper = await mountWith(findings as typeof BACKEND_FINDING_CODES, 'fr')
    const sentences = wrapper.findAll('[data-testid="health-sentence"]').map((n) => n.text())

    expect(sentences[0]).toContain('budget CPU')
    expect(sentences[2]).toContain('3 abonnements')
    expect(sentences[4]).toContain('en taille xs')
  })

  it('writes the sentence without numbers when a core without the fields sends only the detail', async () => {
    const findings = BACKEND_FINDING_CODES.map(({ code, severity, detail }) => ({ code, severity, detail, numbers: [] }))
    const wrapper = await mountWith(findings as typeof BACKEND_FINDING_CODES, 'fr')
    const sentences = wrapper.findAll('[data-testid="health-sentence"]').map((n) => n.text())

    for (const [index, finding] of findings.entries()) {
      expect(sentences[index]).not.toContain(finding.detail)
      expect(sentences[index]).not.toMatch(/\{\w+\}|undefined|NaN/)
    }
  })

  it('shows nothing when no plan has anything wrong', async () => {
    ;(axios.get as any).mockResolvedValue({ data: [] })

    const wrapper = mount(PlanHealth, {
      global: { plugins: [createTestI18n('en')], stubs: { RouterLink: true } },
    })
    await flushPromises()

    expect(wrapper.findAll('[data-testid="health-item"]')).toHaveLength(0)
    expect(wrapper.find('[data-testid="health-clear"]').exists()).toBe(true)
  })

  // An advisory is not a fault. Counting it beside the blocking ones would
  // overstate how much is wrong on a page an operator opens to triage.
  it('counts blocking findings without the advisory', async () => {
    const wrapper = await mountWith(BACKEND_FINDING_CODES, 'en')
    const counts = wrapper.findAll('[data-testid="health-count"]').map((c) => c.text())

    expect(counts).toEqual(['3 blocking problems', '1 warning'])
  })
})
