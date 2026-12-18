<!-- Clés d'accès (board 458, Settings "keys"): the terminal key, and the SSH
     keys for whoever fetches courses from a private Git repository. Who sees
     them is the main menu's rule for its SSH keys entry, kept as it was. -->
<template>
  <PageFrame>
    <PageHeader :title="t('accountKeys.title')" :intro="t('accountKeys.intro')" />
    <TerminalKeyPanel />
    <SshKeysPanel v-if="sshKeysEnabled" admin-only />
  </PageFrame>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import TerminalKeyPanel from '../Settings/TerminalKeyPanel.vue'
import SshKeysPanel from '../Settings/SshKeysPanel.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useCurrentUserStore } from '../../stores/currentUser'

const { t } = useTranslations({
  en: { accountKeys: { title: 'Access keys', intro: 'The keys that open your terminals and your Git repositories.' } },
  fr: { accountKeys: { title: "Clés d'accès", intro: 'Les clés qui ouvrent vos terminaux et vos dépôts Git.' } }
})

// As MainNavMenu: the "Conception de cours" category (administrators, course_conception)
// holds the SSH keys entry (ssh_key_management). Change both together.
const { createReactiveFlag } = useFeatureFlags()
const courseConception = createReactiveFlag('course_conception')
const sshKeyManagement = createReactiveFlag('ssh_key_management')
const currentUser = useCurrentUserStore()
const sshKeysEnabled = computed(() =>
  !!currentUser.userRoles?.includes('administrator') && courseConception.value && sshKeyManagement.value
)
</script>
