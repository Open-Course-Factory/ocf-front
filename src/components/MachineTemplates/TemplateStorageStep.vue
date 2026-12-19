<!--
  Step 3: extra disks. A block disk needs a VM: with a container the block
  option is disabled with its reason, and the author decides to switch.
-->
<template>
  <div>
    <p class="form-text">{{ t('machineTemplates.disksHint', { max: MAX_DISKS, maxGb: MAX_DISK_GB }) }}</p>
    <!-- A template not yet saved is created in the current organization. -->
    <OrgDiskQuotaLine :organization-id="draft.organization_id ?? currentOrganizationId" />
    <p v-if="!draft.disks.length" class="labinux-checkbox-list-hint">{{ t('machineTemplates.disksNone') }}</p>

    <div v-for="(disk, index) in draft.disks" :key="index" class="list-item-card" :data-testid="`template-disk-${index}`">
      <div class="item-info">
        <div class="form-row">
          <div class="form-group">
            <label :for="`template-disk-name-${index}`">{{ t('machineTemplates.diskName') }}</label>
            <input :id="`template-disk-name-${index}`" v-model="disk.name" type="text" class="form-control" />
          </div>
          <div class="form-group">
            <label :for="`template-disk-size-${index}`">{{ t('machineTemplates.diskSize') }}</label>
            <input :id="`template-disk-size-${index}`" v-model.number="disk.size_gb" type="number" :min="MIN_DISK_GB" :max="MAX_DISK_GB" class="form-control" />
          </div>
          <div class="form-group">
            <label :for="`template-disk-type-${index}`">{{ t('machineTemplates.diskType') }}</label>
            <select :id="`template-disk-type-${index}`" v-model="disk.type" class="form-control" :data-testid="`template-disk-type-${index}`">
              <option value="filesystem">{{ t('machineTemplates.diskFilesystem') }}</option>
              <option value="block" :disabled="!blockDiskAllowed(draft.instance_kind)">
                {{ t('machineTemplates.diskBlock') }}{{ blockDiskAllowed(draft.instance_kind) ? '' : ` (${t('machineTemplates.blockNeedsVm')})` }}
              </option>
            </select>
          </div>
          <div v-if="disk.type === 'filesystem'" class="form-group">
            <label :for="`template-disk-path-${index}`">{{ t('machineTemplates.diskPath') }}</label>
            <input :id="`template-disk-path-${index}`" v-model="disk.path" type="text" class="form-control" placeholder="/srv/data" />
          </div>
        </div>
      <span class="text-danger labinux-mt-disk-problem" :data-testid="`template-disk-problem-${index}`">{{ problemText(disk) }}</span>
      </div>
      <div class="item-actions">
        <button type="button" class="btn btn-sm btn-outline-danger" @click="draft.disks.splice(index, 1)">
          {{ t('machineTemplates.removeDisk') }}
        </button>
      </div>
    </div>

    <button
      type="button"
      class="btn btn-sm btn-outline-primary"
      :disabled="!canAddDisk(draft.disks)"
      data-testid="template-add-disk"
      @click="draft.disks.push({ name: `disk${draft.disks.length + 1}`, size_gb: 8, type: 'filesystem', path: '' })"
    >
      <Plus :size="16" aria-hidden="true" /> {{ t('machineTemplates.addDisk') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { computed } from 'vue'
import OrgDiskQuotaLine from './OrgDiskQuotaLine.vue'
import { useOrganizationsStore } from '../../stores/organizations'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { MAX_DISKS, MAX_DISK_GB, MIN_DISK_GB, blockDiskAllowed, canAddDisk, diskProblem } from '../../utils/machineTemplateRules'
import type { MachineTemplate, TemplateDisk } from '../../types/machineTemplate'

const props = defineProps<{ draft: MachineTemplate }>()
const { t } = useMachineTemplateI18n()
const draft = computed(() => props.draft)
const organizationsStore = useOrganizationsStore()
const currentOrganizationId = computed(() => organizationsStore.currentOrganization?.id)

function problemText(disk: TemplateDisk): string {
  const problem = diskProblem(disk, draft.value.instance_kind)
  return problem ? t(`machineTemplates.diskProblem.${problem}`, { min: MIN_DISK_GB, max: MAX_DISK_GB }) : ''
}
</script>

<style scoped>
/* Reserved: a disk's problem appears without moving the rows below. */
.labinux-mt-disk-problem {
  display: block;
  min-height: 1.5em;
}
</style>
