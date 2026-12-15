/**
 * The GPL programs the page sends to the browser, named with the versions the
 * pinned unkernel ships: a bump of unkernel that changes one fails here until
 * the notices page says so.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { readFileSync } from 'fs'
import { createRequire } from 'module'
import path from 'path'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ path: '/help/account/third-party-notices', fullPath: '/', query: {}, params: {}, meta: {} })
}))

import ThirdPartyNotices from '../../src/components/Pages/Help/ThirdPartyNotices.vue'

const unkernelDir = path.dirname(createRequire(import.meta.url).resolve('unkernel/package.json'))
const thirdParty = readFileSync(path.join(unkernelDir, 'THIRD-PARTY.md'), 'utf-8')
const shippedVersion = (pattern: RegExp) => thirdParty.match(pattern)?.[1]

describe('third-party notices — GPL programs', () => {
  it('names every GPL program unkernel ships, with the version its THIRD-PARTY.md gives', () => {
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
    const text = mount(ThirdPartyNotices, { global: { plugins: [i18n], stubs: { RouterLink: RouterLinkStub } } }).text()

    expect(text).toContain(`Linux kernel ${shippedVersion(/\*\*Linux\*\* (\S+),/)}`)
    expect(text).toContain(`BusyBox ${shippedVersion(/\*\*BusyBox\*\* (\S+),/)}`)
    expect(text).toContain(`virglrenderer ${shippedVersion(/\[virglrenderer\]\([^)]*\) (\S+)/)}`)
    expect(text).toContain(`Emscripten ${shippedVersion(/\[Emscripten\]\([^)]*\) (\S+)/)}`)
    expect(text).toContain('virgl.wasm')
    expect(text).toContain('kwvk-naga.wasm')
  })
})
