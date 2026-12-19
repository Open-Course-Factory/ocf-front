<!--
  How much of the organization's extra-disk quota its labs hold now, beside
  the disks an author gives a machine (GET /organizations/:id/disk-quota, the
  reading a launch is refused on). The line keeps its place, empty, until the
  answer comes, and stays empty when there is none to read.
-->
<template>
  <p class="form-text labinux-org-disk-quota" data-testid="org-disk-quota">
    <template v-if="quota">
      <HardDrive :size="16" aria-hidden="true" />
      {{ t('orgDiskQuota.line', { used: quota.disk_used_gb, quota: quota.disk_quota_gb }) }}
    </template>
  </p>
</template>

<script setup lang="ts">
import { HardDrive } from 'lucide-vue-next'
import { ref, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { terminalService } from '../../services/domain/terminal/terminalService'
import type { OrgDiskQuota } from '../../types/terminal'

const props = defineProps<{ organizationId?: string | null }>()

const { t } = useTranslations({
  en: { orgDiskQuota: { line: 'Organization\'s extra disks: {used} GB used of {quota} GB' } },
  fr: { orgDiskQuota: { line: 'Disques supplémentaires de l\'organisation : {used} Go utilisés sur {quota} Go' } }
})

const quota = ref<OrgDiskQuota | null>(null)

watch(() => props.organizationId, async (orgId) => {
  quota.value = null
  if (!orgId) return
  // A reader below teacher in the organization is refused: nothing to show.
  quota.value = await terminalService.getOrgDiskQuota(orgId).catch(() => null)
}, { immediate: true })
</script>

<style scoped>
/* Reserved: the line arrives without moving what follows. */
.labinux-org-disk-quota {
  min-height: 1.5em;
}
</style>
