/**
 * useApiErrorCode reads ocf-core's errors.Abort shape — an HTTP status in
 * error_code, the stable code in error_message — for every coded-error
 * composable. Pinned through its two callers, which differ only in what an
 * unknown failure shows: the admin pages keep the backend's own sentence,
 * the AI assistant never shows raw text.
 */
import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { useAdminUserError } from '../../src/composables/useAdminUserError'
import { useAiAssistantError } from '../../src/composables/useAiAssistantError'
import { apiErrorCode } from '../../src/composables/useApiErrorCode'

function runInSetup<T>(fn: () => T, locale: 'en' | 'fr' = 'en'): T {
  let captured!: T
  const Dummy = defineComponent({
    setup() {
      captured = fn()
      return () => h('div')
    }
  })
  mount(Dummy, {
    global: {
      plugins: [createI18n({ legacy: false, locale, fallbackLocale: 'en', messages: { en: {}, fr: {} }, missingWarn: false })]
    }
  })
  return captured
}

const aborted = (status: number, code: string) => ({ response: { status, data: { error_code: status, error_message: code } } })

describe('useApiErrorCode', () => {
  // ocf-core !886: every path that sets a password answers password_too_weak;
  // the admin pages say the same rule as the account pages' checklist.
  it('says the one password rule when the server finds the password too weak', () => {
    const describeError = runInSetup(() => useAdminUserError(), 'fr')
    expect(describeError(aborted(400, 'password_too_weak'), 'fallback'))
      .toBe('Le mot de passe doit contenir 8 caractères au moins, une majuscule et un chiffre.')
    expect(describeError(aborted(400, 'password_too_short'), 'fallback')).toBe('password_too_short')
  })

  it('translates a known code for the admin pages and keeps an unknown sentence as written', () => {
    const describeError = runInSetup(() => useAdminUserError(), 'fr')
    expect(describeError(aborted(404, 'user_not_found'), 'fallback')).toBe('Cet utilisateur n’existe plus.')
    expect(describeError(aborted(400, 'Cannot delete a user who owns organizations'), 'fallback'))
      .toBe('Cannot delete a user who owns organizations')
    expect(describeError({}, 'fallback')).toBe('fallback')
  })

  it('translates a known code for the AI assistant and falls back for anything else', () => {
    const { aiAssistantErrorMessage } = runInSetup(() => useAiAssistantError())
    expect(aiAssistantErrorMessage(aborted(400, 'ai_key_required'), 'generic')).toContain('enter the API key again')
    expect(aiAssistantErrorMessage(aborted(500, 'dial tcp: connection refused'), 'generic')).toBe('generic')
  })
})

describe('apiErrorCode', () => {
  it('reads the code from error_message under errors.Abort, or from a string error_code', () => {
    expect(apiErrorCode({ response: { data: { error_code: 409, error_message: 'ai_not_configured' } } })).toBe('ai_not_configured')
    expect(apiErrorCode({ response: { data: { error_code: 'subscription_past_due', error_message: 'Payment overdue' } } })).toBe('subscription_past_due')
    expect(apiErrorCode(new Error('Network Error'))).toBeUndefined()
  })
})
