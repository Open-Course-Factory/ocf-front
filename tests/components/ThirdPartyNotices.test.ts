/**
 * The GPL programs the page sends to the browser, named with the versions the
 * pinned unkernel ships: a bump of unkernel that changes one fails here until
 * the notices page says so.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia } from 'pinia'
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
const mountPage = () => mount(ThirdPartyNotices, {
  global: {
    plugins: [createPinia(), createI18n({ legacy: false, locale: 'en', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })],
    stubs: { RouterLink: RouterLinkStub }
  }
})
const shippedVersion = (pattern: RegExp) => thirdParty.match(pattern)?.[1]

describe('third-party notices — GPL programs', () => {
  it('names every GPL program unkernel ships, with the version its THIRD-PARTY.md gives', () => {
    const text = mountPage().text()

    expect(text).toContain(`Linux kernel ${shippedVersion(/\*\*Linux\*\* (\S+),/)}`)
    expect(text).toContain(`BusyBox ${shippedVersion(/\*\*BusyBox\*\* (\S+),/)}`)
    expect(text).toContain(`virglrenderer ${shippedVersion(/\[virglrenderer\]\([^)]*\) (\S+)/)}`)
    expect(text).toContain(`Emscripten ${shippedVersion(/\[Emscripten\]\([^)]*\) (\S+)/)}`)
    expect(text).toContain('virgl.wasm')
    expect(text).toContain('kwvk-naga.wasm')
  })

  // The GPL asks that its text go with the program, and the BSD and MIT parts
  // of virgl that their notices go with the binary: both are served as copies
  // of the pinned unkernel's own files.
  it.each([
    ['/licenses/GPL-2.0.txt', 'LICENSE'],
    ['/licenses/unkernel-third-party.txt', 'THIRD-PARTY.md']
  ])('links %s, a copy of unkernel\'s %s', (served, original) => {
    const links = mountPage().findAll('a').map(a => a.attributes('href'))

    expect(links).toContain(served)
    expect(readFileSync(path.join('public', served), 'utf-8')).toBe(readFileSync(path.join(unkernelDir, original), 'utf-8'))
  })

  it('links the licence list the desktop page ships with its own bundle', () => {
    expect(mountPage().findAll('a').map(a => a.attributes('href'))).toContain('/unkernel-desktop/licenses.md')
  })
})
