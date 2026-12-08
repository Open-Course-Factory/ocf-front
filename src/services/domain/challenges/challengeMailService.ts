/**
 * The weekly challenge e-mail, for platform administrators: whether ocf-core
 * sends it at all, what it looks like, and a copy to oneself.
 */
import axios from 'axios'

export type MailLang = 'fr' | 'en'

export interface MailingStatus {
  /** False while CHALLENGE_LINK_KEY is unset: no challenge e-mail leaves. */
  links_enabled: boolean
  /** How often the mail job runs: an opening's e-mail leaves within it. */
  interval_minutes: number
}

export interface WeeklyMailPreview {
  subject: string
  html: string
}

export const challengeMailService = {
  async status(): Promise<MailingStatus> {
    return (await axios.get('/challenges/mailing-status')).data
  },

  async preview(challengeId: string, lang: MailLang): Promise<WeeklyMailPreview> {
    return (await axios.get(`/challenges/${challengeId}/weekly-mail-preview`, { params: { lang } })).data
  },

  /** Mails the weekly e-mail to the calling administrator alone, nothing recorded; gives their address. */
  async sendToMe(challengeId: string, lang: MailLang): Promise<string> {
    return (await axios.post(`/challenges/${challengeId}/weekly-mail-test`, { lang })).data.sent_to
  }
}
