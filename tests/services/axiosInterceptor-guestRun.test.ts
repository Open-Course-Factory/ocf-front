/**
 * A public challenge's guest token goes to its own run's routes and nowhere
 * else, and a 401 on those ends the run without logging anyone out.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { getAxiosInterceptorHarness } from '../helpers/axiosInterceptor'

import { tokenService } from '../../src/services/auth/tokenService'
import { useCurrentUserStore } from '../../src/stores/currentUser'
import { setupAxiosInterceptors } from '../../src/services/core/http/axiosInterceptor'
import { saveGuestRun, clearGuestRun, guestRunExpired } from '../../src/services/auth/guestRun'

const mockedTokenService = vi.mocked(tokenService)
const harness = getAxiosInterceptorHarness()

const RUN = 'run-1'
const request = (url: string) => harness.requestInterceptor({ url, method: 'get', headers: {} as any })

describe('axiosInterceptor with a guest run', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearGuestRun()
    guestRunExpired.value = false
    saveGuestRun({ number: 6, run: RUN, token: 'guest-token', expiresAt: '2026-11-29T12:20:00Z' })
    setupAxiosInterceptors()
  })

  it('sends the guest token on its run\'s routes', () => {
    mockedTokenService.hasValidToken.mockReturnValue(false)
    expect(request(`/scenario-sessions/${RUN}/verify`).headers.Authorization).toBe('Bearer guest-token')
    expect(request(`scenario-sessions/${RUN}/info`).headers.Authorization).toBe('Bearer guest-token')
  })

  it('sends it there even when someone is signed in: the run is the guest\'s', () => {
    mockedTokenService.getAccessToken.mockReturnValue('user-token')
    mockedTokenService.hasValidToken.mockReturnValue(true)
    expect(request(`/scenario-sessions/${RUN}/info`).headers.Authorization).toBe('Bearer guest-token')
  })

  it('never sends it to another run or another route', () => {
    mockedTokenService.hasValidToken.mockReturnValue(false)
    expect(request('/scenario-sessions/other-run/info').headers.Authorization).toBeUndefined()
    expect(request(`/scenario-sessions/${RUN}`).headers.Authorization).toBeUndefined()
    expect(request('/users/me').headers.Authorization).toBeUndefined()
  })

  it('leaves the user token on every other route', () => {
    mockedTokenService.getAccessToken.mockReturnValue('user-token')
    mockedTokenService.hasValidToken.mockReturnValue(true)
    expect(request('/users/me').headers.Authorization).toBe('Bearer user-token')
  })

  it('ends the run on a 401 from its routes, without logging out', async () => {
    const autoLogout = vi.fn()
    vi.mocked(useCurrentUserStore).mockReturnValue({ autoLogout } as any)
    const error = { response: { status: 401, data: {} }, config: { url: `/scenario-sessions/${RUN}/verify` } }

    await expect(harness.responseErrorInterceptor(error)).rejects.toBe(error)

    expect(guestRunExpired.value).toBe(true)
    expect(autoLogout).not.toHaveBeenCalled()
  })

  it('still logs out on a 401 from any other route', async () => {
    const autoLogout = vi.fn()
    vi.mocked(useCurrentUserStore).mockReturnValue({ autoLogout } as any)
    const error = { response: { status: 401, data: {} }, config: { url: '/users/me' } }

    await expect(harness.responseErrorInterceptor(error)).rejects.toBe(error)

    expect(guestRunExpired.value).toBe(false)
    expect(autoLogout).toHaveBeenCalledOnce()
  })
})
