<!--
  The panel of a machine or a switch picked on the drawing: rename it, give a
  machine a colour, another template or a script of this lab's own, delete it.
  The main machine and the Internet node say why they cannot go.
-->
<template>
  <aside class="labinux-lab-panel" :data-testid="`lab-panel-${kind}`">
    <header v-if="closable" class="labinux-lab-panel-head">
      <strong>{{ kind === 'machine' ? t('labNetwork.machine') : t('labNetwork.switch') }}</strong>
      <button type="button" class="btn btn-sm btn-link" :aria-label="t('labNetwork.close')" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </header>

    <div class="form-group">
      <label for="lab-part-name">{{ t('labNetwork.name') }}</label>
      <div class="labinux-lab-panel-row">
        <input id="lab-part-name" v-model.trim="name" type="text" maxlength="63" class="form-control" :disabled="readonly" data-testid="lab-part-name" />
        <button v-if="!readonly" type="button" class="btn btn-sm btn-outline-primary" :disabled="!nameChanged || !nameOk" data-testid="lab-part-rename" @click="emit('rename', name)">
          {{ t('labNetwork.rename') }}
        </button>
      </div>
      <span class="labinux-lab-panel-slot" :class="nameOk ? 'form-text' : 'text-danger'">{{ nameOk ? '' : t('labNetwork.nameProblem') }}</span>
    </div>

    <LabMachineColour v-if="kind === 'machine'" :order="part.order ?? 0" :color="part.color" :readonly="readonly" @pick="color => emit('color', color)" />

    <div v-if="kind === 'machine'" class="form-group">
      <label for="lab-part-template">{{ t('labNetwork.template') }}</label>
      <div class="labinux-lab-panel-row">
        <select id="lab-part-template" v-model="templateId" class="form-control" :disabled="readonly" data-testid="lab-part-template">
          <option v-for="template in templates" :key="template.id" :value="template.id">{{ template.title || template.name }}</option>
        </select>
        <button v-if="!readonly" type="button" class="btn btn-sm btn-outline-primary" :disabled="templateId === part.machine_template_id || !!templateNotInBrowser" data-testid="lab-part-change-template" @click="emit('change-template', templateId)">
          {{ t('labNetwork.changeTemplate') }}
        </button>
      </div>
      <span class="labinux-lab-panel-slot text-danger">{{ templateNotInBrowser ? tm(notInBrowserMessageKey(templateNotInBrowser)) : '' }}</span>
    </div>

    <!-- What the template gives the machine: changed in the template itself,
         in a new browser tab, so the lab being edited stays as it is. -->
    <template v-if="kind === 'machine' && template">
      <dl class="labinux-lab-panel-facts">
        <dt>{{ tm('machineTemplates.smallestSize') }}</dt>
        <dd data-testid="lab-part-size">{{ template.instance_type?.toUpperCase() }}</dd>
        <dt>{{ tm('machineTemplates.ports') }}</dt>
        <dd data-testid="lab-part-ports">{{ template.ports?.length ? template.ports.map(p => p.name).join(', ') : tm('machineTemplates.portsHint') }}</dd>
      </dl>
      <!-- The script is what sets the machine up: read here, changed in the
           template, in a new browser tab so the lab being edited stays as it is. -->
      <div class="labinux-lab-panel-script-head">
        <span class="form-label">{{ tm('machineTemplates.setupScript') }}</span>
        <span v-if="!readonly" class="labinux-lab-panel-links">
          <router-link v-if="canEditTemplate(template)" :to="`/machine-templates/${template.id}`" target="_blank" data-testid="lab-part-edit-template">
            {{ tm('machineTemplates.editTemplate') }}
          </router-link>
          <router-link :to="{ path: '/machine-templates/new', query: { from: template.id } }" target="_blank" data-testid="lab-part-copy-template">
            {{ tm('machineTemplates.copyAndEdit') }}
          </router-link>
        </span>
      </div>
      <pre v-if="template.setup_script" class="labinux-lab-panel-script" data-testid="lab-part-setup-script">{{ template.setup_script }}</pre>
      <p v-else class="form-text" data-testid="lab-part-setup-script">{{ tm('machineTemplates.setupNone') }}</p>
    </template>

    <div v-if="kind === 'machine' && (!readonly || labScript)" class="form-group">
      <label for="lab-part-lab-script">{{ t('labNetwork.labScript') }}</label>
      <textarea
        id="lab-part-lab-script"
        v-model="labScript"
        class="form-control labinux-lab-panel-script-field"
        rows="8"
        spellcheck="false"
        :disabled="readonly"
        data-testid="lab-part-lab-script"
      ></textarea>
      <span class="form-text">{{ t('labNetwork.labScriptHint') }}</span>
      <button v-if="!readonly" type="button" class="btn btn-sm btn-outline-primary" :disabled="labScript === (part.setup_script ?? '')" data-testid="lab-part-save-script" @click="emit('save-script')">
        {{ t('labNetwork.saveScript') }}
      </button>
    </div>

    <!-- Every cable, reachable without pointing at it on the drawing, where a
         node may cover it. -->
    <div v-if="cables?.length" class="form-group">
      <span class="form-label">{{ t('labNetwork.cables') }}</span>
      <ul class="labinux-lab-panel-cables">
        <li v-for="cable in cables" :key="cable.id">
          <button type="button" class="btn btn-sm btn-link" data-testid="lab-part-cable" @click="emit('select-cable', cable.id)">{{ cable.label }}</button>
        </li>
      </ul>
    </div>

    <!-- The page's own tools for this part, such as adding a cable. -->
    <slot />

    <p v-if="main" class="form-text">{{ t('labNetwork.mainNotDeletable') }}</p>
    <p v-if="part.kind === 'internet'" class="form-text">{{ t('labNetwork.internetSwitch') }}</p>
    <button v-if="!readonly && !main" type="button" class="btn btn-sm btn-outline-danger" data-testid="lab-part-delete" @click="emit('delete')">
      <Trash2 :size="16" aria-hidden="true" /> {{ t('labNetwork.delete') }}
    </button>
  </aside>
</template>

<script setup lang="ts">
import { Trash2, X } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import LabMachineColour from './LabMachineColour.vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { canEditTemplate, cannotRunInBrowser, hostnameAllowed } from '../../utils/machineTemplateRules'
import { notInBrowserMessageKey } from '../../utils/browserLabRefusal'
import { isMainMachine, type MachineColorKey } from '../../utils/labNetwork'
import type { MachineTemplate } from '../../types/machineTemplate'

// What the lab adds to the machine, as written so far: the page keeps it until it is saved.
const labScript = defineModel<string>('labScript', { default: '' })
const props = withDefaults(defineProps<{
  kind: 'machine' | 'switch'
  // A machine (order, machine_template_id) or a switch (kind).
  part: { name: string, order?: number, color?: string, machine_template_id?: string, setup_script?: string, kind?: string }
  // The templates the machine may move to (templatesForLab).
  templates?: MachineTemplate[]
  // Its cables, each with the words that name it ("eth1 → lan · VLAN 10").
  cables?: { id: string, label: string }[]
  // The machine's current template, whose setup the panel shows.
  template?: MachineTemplate
  // Where the lab runs: its machine setting.
  machine?: string
  readonly: boolean
  // False under a machine's own tab, which names it and stays open: no heading, no close.
  closable?: boolean
}>(), { closable: true, machine: 'incus' })
const emit = defineEmits<{
  rename: [name: string]
  color: [color: MachineColorKey | '']
  'change-template': [templateId: string]
  'save-script': []
  delete: []
  'select-cable': [cableId: string]
  close: []
}>()

const { t } = useLabNetworkI18n()
const { t: tm } = useMachineTemplateI18n()

const name = ref('')
const templateId = ref('')
// Not at each change of the part: a colour saved leaves the name being typed.
watch([() => props.part.name, () => props.part.machine_template_id], ([partName, partTemplate]) => {
  name.value = partName
  templateId.value = partTemplate ?? ''
}, { immediate: true })

// The machine's own template stays, whatever it is: only a move is judged.
// The template picked when it cannot run in the browser; undefined otherwise.
const templateNotInBrowser = computed(() => {
  const picked = props.templates?.find(tp => tp.id === templateId.value)
  return templateId.value !== props.part.machine_template_id && cannotRunInBrowser(picked, props.machine) ? picked : undefined
})

const main = computed(() => props.kind === 'machine' && isMainMachine(props.part))
const nameChanged = computed(() => name.value !== props.part.name)
// Machine and switch names are DNS labels on ocf-core's side too (LabMachineNameProblem).
const nameOk = computed(() => !!name.value && hostnameAllowed(name.value))
</script>
