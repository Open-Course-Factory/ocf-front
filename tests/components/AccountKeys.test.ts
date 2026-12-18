/**
 * Clés d'accès (board 458): the terminal key for everyone, the SSH keys for
 * whoever reached the SSH key page before: an administrator, under the course
 * conception feature and the ssh_key_management flag (the main menu's rule).
 * The administrator badge says why they see it.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const flags = { course_conception: ref(true), ssh_key_management: ref(true) } as Record<string, ReturnType<typeof ref<boolean>>>
vi.mock('../../src/composables/useFeatureFlags', () => ({ useFeatureFlags: () => ({ createReactiveFlag: (name: string) => flags[name] }) }))
const roles = ref<string[]>(['administrator'])
vi.mock('../../src/stores/currentUser', () => ({ useCurrentUserStore: () => ({ get userRoles() { return roles.value } }) }))

import i18n from '../../src/i18n'
import AccountKeys from '../../src/components/Pages/AccountKeys.vue'

function mountPage() {
  return mount(AccountKeys, { global: { plugins: [i18n], stubs: { TerminalKeyPanel: { template: '<section data-testid="terminal-key" />' }, SshKeysPanel: { template: '<section data-testid="ssh-keys" />' } } } })
}

describe('AccountKeys', () => {
  it.each([
    ['an administrator with both features', ['administrator'], true, true, true],
    ['a member', ['member'], true, true, false],
    ['an administrator without course conception', ['administrator'], false, true, false],
    ['an administrator without SSH key management', ['administrator'], true, false, false],
  ])('%s: SSH keys shown = %s', (_who, userRoles, conception, sshKeys, shown) => {
    roles.value = userRoles
    flags.course_conception.value = conception
    flags.ssh_key_management.value = sshKeys
    const w = mountPage()

    expect(w.find('[data-testid="terminal-key"]').exists()).toBe(true)
    expect(w.find('[data-testid="ssh-keys"]').exists()).toBe(shown)
  })
})
