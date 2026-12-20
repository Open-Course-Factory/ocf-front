/** Every request asks ocf-core for the language chosen in the app, not the browser's. */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getAxiosInterceptorHarness } from '../helpers/axiosInterceptor'

import i18n from '../../src/i18n'
import { setupAxiosInterceptors } from '../../src/services/core/http/axiosInterceptor'

const harness = getAxiosInterceptorHarness()
const request = (url: string) => harness.requestInterceptor({ url, method: 'get', headers: {} as any })

describe('axiosInterceptor Accept-Language', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setupAxiosInterceptors()
  })

  it('sends the app\'s language, and the new one as soon as it changes', () => {
    i18n.global.locale.value = 'fr'
    expect(request('/scenarios').headers['Accept-Language']).toBe('fr')

    i18n.global.locale.value = 'en'
    expect(request('/scenarios').headers['Accept-Language']).toBe('en')
  })

  it('sends it on the login request too', () => {
    i18n.global.locale.value = 'fr'
    expect(request('/auth/login').headers['Accept-Language']).toBe('fr')
  })
})
