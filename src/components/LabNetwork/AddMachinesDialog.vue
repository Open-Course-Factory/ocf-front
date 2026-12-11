<!--
  Adds machines to a lab, after unlab's "Add machines": a template, how many,
  a hostname numbered when there are several, within the machine slots the
  author's plan leaves.
-->
<template>
  <BaseModal
    :visible="true"
    :title="t('labNetwork.dialogTitle')"
    size="medium"
    :show-default-footer="true"
    :confirm-text="t('labNetwork.add')"
    :cancel-text="t('labNetwork.cancel')"
    :confirm-disabled="!names.length"
    @close="emit('cancel')"
    @confirm="emit('add', templateId, names, replaceMain)"
  >
    <!-- A browser holds fewer machines: ocf-core says how many when it refuses one. -->
    <p v-if="!inBrowser" class="form-text" data-testid="add-machines-slots">{{ t('labNetwork.slots', { count: slotsLeft }, slotsLeft) }}</p>
    <p v-if="labTotal" class="form-text" data-testid="add-machines-total">{{ labTotal }}</p>

    <div v-if="defaultMain" class="form-group">
      <label class="checkbox-label">
        <input v-model="replaceMain" type="checkbox" data-testid="add-machines-replace" />
        {{ t('labNetwork.replaceDefault', { name: defaultMain }) }}
      </label>
      <span class="form-text">{{ t('labNetwork.replaceDefaultHint') }}</span>
    </div>

    <div class="form-group">
      <label for="add-machines-template">{{ t('labNetwork.template') }}</label>
      <select id="add-machines-template" v-model="templateId" class="form-control" data-testid="add-machines-template">
        <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.title || template.name }}</option>
      </select>
    </div>

    <div class="form-row">
      <div class="form-group">
        <label for="add-machines-count">{{ t('labNetwork.howMany') }}</label>
        <input id="add-machines-count" v-model.number="count" type="number" min="1" :max="slotsLeft" class="form-control" data-testid="add-machines-count" />
      </div>
      <div class="form-group">
        <label for="add-machines-hostname">{{ t('labNetwork.hostname') }}</label>
        <input id="add-machines-hostname" v-model.trim="hostname" type="text" maxlength="60" class="form-control" data-testid="add-machines-hostname" />
        <span class="form-text">{{ t('labNetwork.hostnameHint', { example: `${hostname || 'web'}-1, ${hostname || 'web'}-2` }) }}</span>
      </div>
    </div>

    <!-- Reserved: the preview or the problem, never a jump in the dialog. -->
    <p class="ocf-add-machines-names" :class="hostnameOk ? 'form-text' : 'text-danger'" data-testid="add-machines-names">
      {{ hostnameOk ? (candidates.length ? t('labNetwork.names', { names: candidates.join(', ') }) : '') : t('labNetwork.nameProblem') }}
    </p>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { numberedHostnames } from '../../utils/labNetwork'
import { hostnameAllowed } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{
  // The templates the lab may use (templatesForLab).
  templates: MachineTemplate[]
  // The names the lab's machines and switches already have.
  takenNames: string[]
  // Machines the author's plan still allows in this lab.
  slots: number
  // The lab runs in the learner's browser, and nowhere else.
  inBrowser?: boolean
  // The lab's untouched default machine, offered for replacement; '' for none.
  defaultMain?: string
  // What the lab's machines already cost, said in sizes; '' for none.
  labTotal?: string
}>()
const emit = defineEmits<{ add: [templateId: string, names: string[], replaceMain: boolean], cancel: [] }>()

// Replacing the default machine takes its place instead of a new slot.
const replaceMain = ref(!!props.defaultMain)
const slotsLeft = computed(() => props.slots + (replaceMain.value ? 1 : 0))
const taken = computed(() => (replaceMain.value ? props.takenNames.filter(n => n !== props.defaultMain) : props.takenNames))

const { t } = useLabNetworkI18n()

const templateId = ref(props.templates[0]?.id ?? '')
const count = ref(1)
const hostname = ref('')

// A template's own hostname is the natural one; its name is the next best.
watch(templateId, id => {
  const template = props.templates.find(tp => tp.id === id)
  hostname.value = (template?.hostname || template?.name || '').toLowerCase()
}, { immediate: true })

const candidates = computed(() => numberedHostnames(hostname.value, Math.max(1, count.value || 1), taken.value))
const hostnameOk = computed(() => !!hostname.value && candidates.value.every(name => hostnameAllowed(name)))

/** The machines to add, or none while the choice is not valid. */
const names = computed(() => {
  const valid = templateId.value && hostnameOk.value && Number.isInteger(count.value) && count.value >= 1 && count.value <= slotsLeft.value
  return valid ? candidates.value : []
})
</script>

<style scoped>
.ocf-add-machines-names {
  min-height: 1.5em;
  margin: 0;
}
</style>
