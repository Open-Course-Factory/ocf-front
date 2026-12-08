/**
 * Next to a challenge, an administrator opens its weekly e-mail as
 * subscribers will read it, in French or English, and mails it to themselves.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import axios from 'axios'
import { createTestI18n } from '../helpers/entityModalHelper'
import ChallengeMailActions from '../../src/components/Challenges/ChallengeMailActions.vue'
import ToastContainer from '../../src/components/UI/ToastContainer.vue'
import { useToast } from '../../src/composables/useToast'

vi.mock('axios')

const PREVIEWS: Record<string, { subject: string; html: string }> = {
  fr: { subject: 'Défi #6 : les journaux', html: '<p>Bonjour</p>' },
  en: { subject: 'Challenge #6: the logs', html: '<p>Hello</p>' }
}

beforeEach(() => {
  vi.mocked(axios.get).mockReset().mockImplementation(async (_url: string, config?: any) => ({ data: PREVIEWS[config.params.lang] }))
  vi.mocked(axios.post).mockReset().mockResolvedValue({ data: {} })
})

const mountActions = (challengeId?: string) =>
  mount(ChallengeMailActions, { props: { challengeId }, global: { plugins: [createTestI18n()] }, attachTo: document.body })

describe('ChallengeMailActions — preview', () => {
  it('shows the e-mail in a sandboxed frame, in the page\'s language with its subject, then in the other', async () => {
    const w = mountActions('c-6')
    await w.get('[data-testid="challenge-mail-preview"]').trigger('click')
    await flushPromises()

    const frame = w.get('[data-testid="challenge-mail-preview-frame"]')
    expect(frame.attributes('sandbox')).toBe('')
    expect(frame.attributes('srcdoc')).toBe('<p>Hello</p>')
    expect(w.text()).toContain('Challenge #6: the logs')

    await w.get('[data-testid="challenge-mail-preview-lang"] button[title="French"]').trigger('click')
    await flushPromises()
    expect(w.get('[data-testid="challenge-mail-preview-frame"]').attributes('srcdoc')).toBe('<p>Bonjour</p>')
    expect(w.text()).toContain('Défi #6 : les journaux')
  })

  it('offers nothing to open for a challenge that no longer exists', () => {
    expect(mountActions(undefined).get('[data-testid="challenge-mail-preview"]').attributes('disabled')).toBeDefined()
  })
})

describe('ChallengeMailActions — a copy to oneself', () => {
  // The toasts the app shows, beside the buttons.
  const mountWithToasts = () => {
    useToast().toasts.value.splice(0)
    const toasts = mount(ToastContainer, { global: { plugins: [createTestI18n()] }, attachTo: document.body })
    return { actions: mountActions('c-6'), toasts }
  }

  it('mails the e-mail, in the page\'s language, to the administrator and says to which address', async () => {
    vi.mocked(axios.post).mockResolvedValue({ data: { sent_to: 'admin@example.org' } })
    const { actions, toasts } = mountWithToasts()
    await actions.get('[data-testid="challenge-mail-send-to-me"]').trigger('click')
    await flushPromises()
    expect(axios.post).toHaveBeenCalledWith('/challenges/c-6/weekly-mail-test', { lang: 'en' })
    expect(toasts.text()).toContain('The e-mail is on its way to admin@example.org.')
  })

  it('says why when ocf-core could not send it', async () => {
    vi.mocked(axios.post).mockRejectedValue({ response: { data: { error_message: 'No mail server' } } })
    const { actions, toasts } = mountWithToasts()
    await actions.get('[data-testid="challenge-mail-send-to-me"]').trigger('click')
    await flushPromises()
    expect(toasts.text()).toContain('No mail server')
  })
})
