/**
 * The invoice cleanup (board InvoiceCleanup of #460, decision 17): the list
 * always comes first, then a confirmation that says how many invoices and how
 * much, with buttons that cannot be read the wrong way.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const post = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({
  default: {
    get: vi.fn(), post,
    defaults: { baseURL: '', headers: { common: {} } },
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } }
  }
}))
vi.mock('../../src/composables/useNotification', () => ({
  useNotification: () => ({ showSuccess: vi.fn(), showError: vi.fn(), showConfirm: vi.fn() })
}))

import InvoiceCleanup from '../../src/components/Pages/Admin/InvoiceCleanup.vue'

const invoice = (id: string, amount: number) => ({
  invoice_id: id, invoice_number: `F-${id}`, customer_id: 'cus_1', amount, currency: 'eur',
  original_status: 'open', action_taken: 'void', created_at: '2026-03-15T10:00:00Z'
})

function preview(details = [invoice('in_1', 2900), invoice('in_2', 8900), invoice('in_3', 1000)]) {
  post.mockResolvedValueOnce({
    data: {
      dry_run: true, currency: 'eur', processed_invoices: details.length + 1, cleaned_invoices: details.length,
      skipped_invoices: 1, failed_invoices: 0, total_amount_cleaned: details.reduce((sum, d) => sum + d.amount, 0),
      cleaned_details: details, skipped_details: ['in_9: already paid'], failed_details: []
    }
  })
}

function mountPage() {
  return mount(InvoiceCleanup, {
    attachTo: document.body,
    global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
  })
}

async function showInvoices(wrapper: ReturnType<typeof mountPage>) {
  await wrapper.find('[data-testid="invoices-preview"]').trigger('click')
  await flushPromises()
}

const execute = (wrapper: ReturnType<typeof mountPage>) => wrapper.find('[data-testid="invoices-execute"]')

describe('InvoiceCleanup', () => {
  beforeEach(() => {
    post.mockReset()
    document.body.innerHTML = ''
  })

  it('always asks Stripe for a preview first, with the chosen criteria', async () => {
    preview()
    const wrapper = mountPage()

    await wrapper.find('#invoice-cleanup-days').setValue('120')
    await wrapper.find('#invoice-cleanup-status').setValue('open')
    await showInvoices(wrapper)

    expect(post).toHaveBeenCalledWith('/invoices/admin/cleanup', { action: 'void', older_than_days: 120, dry_run: true, status: 'open' })
    expect(wrapper.find('[data-testid="invoices-dry-run"]').exists()).toBe(false)
  })

  it('chooses every invoice found and says how many and how much', async () => {
    preview()
    const wrapper = mountPage()
    await showInvoices(wrapper)

    expect(wrapper.find('[data-testid="invoices-selection"]').text()).toContain('3 invoices chosen, €128.00 in total.')
    expect(execute(wrapper).text()).toBe('Void 3 invoices')
  })

  it('names the action and the count on the button, in the singular too', async () => {
    preview()
    const wrapper = mountPage()
    await wrapper.find('#invoice-cleanup-action').setValue('uncollectible')
    await showInvoices(wrapper)

    await wrapper.find('[data-testid="invoice-pick-in_1"]').setValue(false)
    await wrapper.find('[data-testid="invoice-pick-in_2"]').setValue(false)

    expect(execute(wrapper).text()).toBe('Write off 1 invoice')
  })

  it('cannot act on nothing', async () => {
    preview()
    const wrapper = mountPage()
    await showInvoices(wrapper)

    await wrapper.find('[data-testid="invoices-choose-none"]').trigger('click')

    expect(execute(wrapper).attributes('disabled')).toBeDefined()
  })

  it('confirms with the count and the amount, then voids exactly the chosen invoices', async () => {
    preview()
    const wrapper = mountPage()
    await showInvoices(wrapper)
    await wrapper.find('[data-testid="invoice-pick-in_3"]').setValue(false)

    await execute(wrapper).trigger('click')
    const dialog = wrapper.find('.base-modal-overlay')
    expect(dialog.find('.base-modal-title').text()).toBe('Void 2 invoices?')
    expect(dialog.text()).toContain('Stripe will void 2 invoices, for €118.00 in total.')
    expect(wrapper.find('[data-testid="invoices-keep"]').text()).toBe('Keep the invoices')

    post.mockResolvedValueOnce({ data: { dry_run: false, currency: 'eur', cleaned_invoices: 2, total_amount_cleaned: 11800, cleaned_details: [invoice('in_1', 2900), invoice('in_2', 8900)], skipped_details: [], failed_details: [] } })
    await wrapper.find('[data-testid="invoices-confirm"]').trigger('click')
    await flushPromises()

    expect(post).toHaveBeenLastCalledWith('/invoices/admin/cleanup', { action: 'void', invoice_ids: ['in_1', 'in_2'], dry_run: false })
    expect(wrapper.find('[data-testid="invoices-done"]').text()).toBe('Stripe voided 2 invoices, for €118.00 in total.')
    expect(wrapper.find('tbody').text()).toContain('Voided')
    // Stripe did change things: the page no longer says it waits for a confirmation.
    expect(wrapper.text()).not.toContain('Nothing changes in Stripe until you confirm.')
  })

  it('keeps the invoices when the confirmation is declined', async () => {
    preview()
    const wrapper = mountPage()
    await showInvoices(wrapper)

    await execute(wrapper).trigger('click')
    await wrapper.find('[data-testid="invoices-keep"]').trigger('click')

    expect(post).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.base-modal-overlay').exists()).toBe(false)
  })

  it('drops the preview when the criteria change', async () => {
    preview()
    const wrapper = mountPage()
    await showInvoices(wrapper)

    await wrapper.find('#invoice-cleanup-days').setValue('30')

    expect(wrapper.find('[data-testid="invoices-results"]').exists()).toBe(false)
  })
})
