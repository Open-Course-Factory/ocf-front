import { describe, it, expect } from 'vitest'
import { onThisClock } from '../../src/utils/serverClock'

describe('onThisClock', () => {
  it('moves a server time onto a computer clock that runs late', () => {
    // The server says 12:00:15 when this computer reads 12:00:00: 15 s behind.
    const received = Date.parse('2026-12-08T12:00:00Z')
    expect(onThisClock('2026-12-08T11:59:50Z', '2026-12-08T12:00:15Z', received)).toBe('2026-12-08T11:59:35.000Z')
  })

  it('leaves the time alone without the server time', () => {
    expect(onThisClock('2026-12-08T11:59:50Z', undefined, Date.now())).toBe('2026-12-08T11:59:50.000Z')
  })
})
