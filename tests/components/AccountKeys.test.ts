/**
 * Clés d'accès (board 458): the terminal key for everyone, the SSH keys for
 * whoever had the SSH key page before (the ssh_key_management flag), on one page.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const sshFlag = ref(false)
vi.mock('../../src/composables/useFeatureFlags', () => ({ useFeatureFlags: () => ({ createReactiveFlag: () => sshFlag }) }))

import i18n from '../../src/i18n'
import AccountKeys from '../../src/components/Pages/AccountKeys.vue'

function mountPage() {
  return mount(AccountKeys, { global: { plugins: [i18n], stubs: { TerminalKeyPanel: { template: '<section data-testid="terminal-key" />' }, SshKeysPanel: { template: '<section data-testid="ssh-keys" />' } } } })
}

describe('AccountKeys', () => {
  it('shows the terminal key, and the SSH keys only behind their flag', async () => {
    sshFlag.value = false
    const w = mountPage()
    expect(w.find('[data-testid="terminal-key"]').exists()).toBe(true)
    expect(w.find('[data-testid="ssh-keys"]').exists()).toBe(false)

    sshFlag.value = true
    await w.vm.$nextTick()
    expect(w.find('[data-testid="ssh-keys"]').exists()).toBe(true)
  })
})
