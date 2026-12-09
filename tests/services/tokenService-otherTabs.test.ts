/**
 * A session opened without "remember me" lives in one tab's sessionStorage,
 * which a new tab does not see. The new tab asks the open ones for it, so a
 * second tab stays signed in, while closing every tab still ends the session.
 * Signing out in one tab signs out all of them.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { BroadcastChannel as WorkerBroadcastChannel } from 'node:worker_threads'
import { TokenService } from '../../src/services/auth/tokenService'

const CHANNEL = 'ocf-session'

function makeJwt(exp: number): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const payload = btoa(JSON.stringify({ exp, sub: 'user-1' }))
  return `${header}.${payload}.fake-signature`
}

describe('TokenService across tabs', () => {
  let otherTab: BroadcastChannel
  let service: TokenService

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    otherTab = new BroadcastChannel(CHANNEL)
    service = new TokenService()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    otherTab.close()
    service.close()
  })

  it('takes the session of a tab already signed in', async () => {
    const token = makeJwt(Math.floor(Date.now() / 1000) + 3600)
    otherTab.onmessage = (event) => {
      if (event.data?.type === 'session-request') otherTab.postMessage({ type: 'session', token })
    }

    await service.adoptSessionFromOtherTabs()

    expect(service.hasValidToken()).toBe(true)
    expect(sessionStorage.getItem('ocf_access_token')).toBe(token)
    expect(localStorage.getItem('ocf_access_token')).toBeNull()
  })

  it('hands its session to a new tab that asks', async () => {
    const token = makeJwt(Math.floor(Date.now() / 1000) + 3600)
    service.setAccessToken(token, false)
    const answer = new Promise(resolve => {
      otherTab.onmessage = (event) => resolve(event.data)
    })

    otherTab.postMessage({ type: 'session-request' })

    expect(await answer).toEqual({ type: 'session', token })
  })

  it('tells the other tabs when it signs out', async () => {
    service.setAccessToken(makeJwt(Math.floor(Date.now() / 1000) + 3600), false)
    const message = new Promise(resolve => {
      otherTab.onmessage = (event) => resolve(event.data)
    })

    service.clearTokens()

    expect(await message).toEqual({ type: 'signed-out' })
  })

  it('signs out when another tab does', async () => {
    service.setAccessToken(makeJwt(Math.floor(Date.now() / 1000) + 3600), false)
    const signedOut = new Promise<void>(resolve => service.onSignedOutElsewhere(resolve))

    otherTab.postMessage({ type: 'signed-out' })
    await signedOut

    expect(service.getAccessToken()).toBeNull()
  })

  // Node shares a BroadcastChannel name across vitest's worker threads, so
  // another test file's sign-out would reach this file's TokenService.
  it('does not hear a sign-out posted by another test file', async () => {
    const token = makeJwt(Math.floor(Date.now() / 1000) + 3600)
    service.setAccessToken(token, false)
    const otherFile = new WorkerBroadcastChannel(CHANNEL)

    otherFile.postMessage({ type: 'signed-out' })
    await new Promise(resolve => setTimeout(resolve, 50))
    otherFile.close()

    expect(service.getAccessToken()).toBe(token)
  })

  it('still hears another tab sign out once its storage is gone', async () => {
    service.setAccessToken(makeJwt(Math.floor(Date.now() / 1000) + 3600), false)
    const signedOut = new Promise<boolean>(resolve => {
      service.onSignedOutElsewhere(() => resolve(true))
      setTimeout(() => resolve(false), 100)
    })
    vi.stubGlobal('localStorage', undefined)

    otherTab.postMessage({ type: 'signed-out' })

    expect(await signedOut).toBe(true)
  })
})
