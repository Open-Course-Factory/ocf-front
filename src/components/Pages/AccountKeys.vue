<!-- Clés d'accès (board 458, Settings "keys"): the terminal key, and the SSH
     keys for whoever fetches courses from a private Git repository (the same
     feature flag as before decides who sees them). -->
<template>
  <PageFrame>
    <PageHeader :title="t('accountKeys.title')" :intro="t('accountKeys.intro')" />
    <TerminalKeyPanel />
    <SshKeysPanel v-if="sshKeysEnabled" />
  </PageFrame>
</template>

<script setup lang="ts">
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import TerminalKeyPanel from '../Settings/TerminalKeyPanel.vue'
import SshKeysPanel from '../Settings/SshKeysPanel.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFeatureFlags } from '../../composables/useFeatureFlags'

const { t } = useTranslations({
  en: { accountKeys: { title: 'Access keys', intro: 'The keys that open your terminals and your Git repositories.' } },
  fr: { accountKeys: { title: "Clés d'accès", intro: 'Les clés qui ouvrent vos terminaux et vos dépôts Git.' } }
})

const sshKeysEnabled = useFeatureFlags().createReactiveFlag('ssh_key_management')
</script>
