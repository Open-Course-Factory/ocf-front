<!--
  The panel of a machine or a switch picked on the drawing: rename it, give a
  machine another template, delete it. The main machine and the Internet node
  say why they cannot go.
-->
<template>
  <aside class="ocf-lab-panel" :data-testid="`lab-panel-${kind}`">
    <header class="ocf-lab-panel-head">
      <strong>{{ kind === 'machine' ? t('labNetwork.machine') : t('labNetwork.switch') }}</strong>
      <button type="button" class="btn btn-sm btn-link" :aria-label="t('labNetwork.close')" @click="emit('close')">
        <i class="fas fa-times" aria-hidden="true"></i>
      </button>
    </header>

    <div class="form-group">
      <label for="lab-part-name">{{ t('labNetwork.name') }}</label>
      <div class="ocf-lab-panel-row">
        <input id="lab-part-name" v-model.trim="name" type="text" maxlength="63" class="form-control" :disabled="readonly" data-testid="lab-part-name" />
        <button v-if="!readonly" type="button" class="btn btn-sm btn-outline-primary" :disabled="!nameChanged || !nameOk" data-testid="lab-part-rename" @click="emit('rename', name)">
          {{ t('labNetwork.rename') }}
        </button>
      </div>
      <span class="ocf-lab-panel-slot" :class="nameOk ? 'form-text' : 'text-danger'">{{ nameOk ? '' : t('labNetwork.nameProblem') }}</span>
    </div>

    <div v-if="kind === 'machine'" class="form-group">
      <label for="lab-part-template">{{ t('labNetwork.template') }}</label>
      <div class="ocf-lab-panel-row">
        <select id="lab-part-template" v-model="templateId" class="form-control" :disabled="readonly" data-testid="lab-part-template">
          <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.title || template.name }}</option>
        </select>
        <button v-if="!readonly" type="button" class="btn btn-sm btn-outline-primary" :disabled="templateId === part.machine_template_id" data-testid="lab-part-change-template" @click="emit('change-template', templateId)">
          {{ t('labNetwork.changeTemplate') }}
        </button>
      </div>
    </div>

    <!-- Every cable, reachable without pointing at it on the drawing, where a
         node may cover it. -->
    <div v-if="cables?.length" class="form-group">
      <span class="form-label">{{ t('labNetwork.cables') }}</span>
      <ul class="ocf-lab-panel-cables">
        <li v-for="cable in cables" :key="cable.id">
          <button type="button" class="btn btn-sm btn-link" data-testid="lab-part-cable" @click="emit('select-cable', cable.id)">{{ cable.label }}</button>
        </li>
      </ul>
    </div>

    <p v-if="main" class="form-text">{{ t('labNetwork.mainNotDeletable') }}</p>
    <p v-if="part.kind === 'internet'" class="form-text">{{ t('labNetwork.internetSwitch') }}</p>
    <button v-if="!readonly && !main" type="button" class="btn btn-sm btn-outline-danger" data-testid="lab-part-delete" @click="emit('delete')">
      <i class="fas fa-trash" aria-hidden="true"></i> {{ t('labNetwork.delete') }}
    </button>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { hostnameAllowed } from '../../utils/machineTemplateRules'
import type { MachineTemplate } from '../../types/machineTemplate'

const props = defineProps<{
  kind: 'machine' | 'switch'
  // A machine (order, machine_template_id) or a switch (kind).
  part: { name: string, order?: number, machine_template_id?: string, kind?: string }
  // The templates the machine may move to (templatesForLab).
  templates?: MachineTemplate[]
  // Its cables, each with the words that name it ("eth1 → lan · VLAN 10").
  cables?: { id: string, label: string }[]
  readonly: boolean
}>()
const emit = defineEmits<{
  rename: [name: string]
  'change-template': [templateId: string]
  delete: []
  'select-cable': [cableId: string]
  close: []
}>()

const { t } = useLabNetworkI18n()

const name = ref('')
const templateId = ref('')
watch(() => props.part, part => {
  name.value = part.name
  templateId.value = part.machine_template_id ?? ''
}, { immediate: true })

const main = computed(() => props.kind === 'machine' && props.part.order === 0)
const nameChanged = computed(() => name.value !== props.part.name)
// Machine and switch names are DNS labels on ocf-core's side too (LabMachineNameProblem).
const nameOk = computed(() => !!name.value && hostnameAllowed(name.value))
</script>
