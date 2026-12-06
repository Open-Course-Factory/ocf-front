/**
 * The line an author reads beside a machine's extra disks: how much of the
 * organization's disk quota its labs hold now.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'
import OrgDiskQuotaLine from '../../src/components/MachineTemplates/OrgDiskQuotaLine.vue'

vi.mock('axios', () => ({ default: { get: vi.fn() } }))
const get = vi.mocked(axios.get)

function mountLine(organizationId: string | null | undefined, locale: 'en' | 'fr' = 'fr') {
  const i18n = createTestI18n()
  ;(i18n.global.locale as unknown as { value: string }).value = locale
  return mount(OrgDiskQuotaLine, { props: { organizationId }, global: { plugins: [i18n] } })
}

describe('OrgDiskQuotaLine', () => {
  beforeEach(() => vi.clearAllMocks())

  it('says how much of the organization\'s disk quota its labs use', async () => {
    get.mockResolvedValue({ data: { disk_quota_gb: 64, disk_used_gb: 12 } })
    const wrapper = mountLine('org-1')
    await flushPromises()

    expect(get).toHaveBeenCalledWith('/organizations/org-1/disk-quota')
    expect(wrapper.text()).toBe('Disques supplémentaires de l\'organisation : 12 Go utilisés sur 64 Go')
  })

  it('keeps its line, empty, when the quota cannot be read', async () => {
    get.mockRejectedValue(new Error('403'))
    const wrapper = mountLine('org-1', 'en')
    await flushPromises()

    expect(wrapper.find('[data-testid="org-disk-quota"]').exists()).toBe(true)
    expect(wrapper.text()).toBe('')
  })

  it('asks nothing without an organization', async () => {
    const wrapper = mountLine(null)
    await flushPromises()

    expect(get).not.toHaveBeenCalled()
    expect(wrapper.text()).toBe('')
  })
})
