/**
 * Abandoning a run: the confirm says what is deleted, and the page learns of
 * the end before ocf-core takes the console away.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { defineComponent } from 'vue'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'

const notify = vi.hoisted(() => ({ showConfirm: vi.fn(), showError: vi.fn() }))
vi.mock('../../src/composables/useNotification', () => ({ useNotification: () => notify }))
const abandonSession = vi.hoisted(() => vi.fn())
vi.mock('../../src/services/domain/scenario', () => ({ scenarioSessionService: { abandonSession } }))

import { useRunAbandon } from '../../src/composables/useRunAbandon'

let abandon: ReturnType<typeof useRunAbandon>
const onEnded = vi.fn()
const onFailed = vi.fn()

describe('abandoning a run', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    notify.showConfirm.mockResolvedValue(true)
    abandonSession.mockResolvedValue(undefined)
    mount(defineComponent({ setup: () => { abandon = useRunAbandon(); return () => null } }), {
      global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
    })
  })

  it('names the machines of a lab of several, and keeps its usual words for one', async () => {
    await abandon({ id: 'run-1', machines: ['router', 'web', 'files'] }, onEnded, onFailed)
    expect(notify.showConfirm.mock.calls[0][0]).toContain('the 3 machines of the lab (router, web, files)')
    await abandon({ id: 'run-1', machines: [] }, onEnded, onFailed)
    expect(notify.showConfirm.mock.calls[1][0]).toContain('This attempt ends and cannot be resumed.')
  })

  it('does nothing when the learner changes their mind', async () => {
    notify.showConfirm.mockResolvedValue(false)
    await abandon({ id: 'run-1', machines: [] }, onEnded, onFailed)
    expect(onEnded).not.toHaveBeenCalled()
    expect(abandonSession).not.toHaveBeenCalled()
  })

  it('says the end before the call, and takes it back when the call fails', async () => {
    abandonSession.mockImplementation(async () => { expect(onEnded).toHaveBeenCalled(); throw new Error('offline') })
    await abandon({ id: 'run-1', machines: [] }, onEnded, onFailed)
    expect(onFailed).toHaveBeenCalled()
    expect(notify.showError).toHaveBeenCalledWith('offline')
  })
})
