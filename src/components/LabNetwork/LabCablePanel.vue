<!--
  The panel of a cable picked on the drawing: untagged, an access VLAN or a
  trunk of tagged VLANs, never both; or delete it.
-->
<template>
  <aside class="ocf-lab-panel" data-testid="lab-panel-cable">
    <header class="ocf-lab-panel-head">
      <strong>{{ t('labNetwork.cable') }}: {{ machineName }} {{ cable.port }} → {{ switchName }}</strong>
      <button type="button" class="btn btn-sm btn-link" :aria-label="t('labNetwork.close')" @click="emit('close')">
        <i class="fas fa-times" aria-hidden="true"></i>
      </button>
    </header>

    <fieldset class="form-group ocf-lab-panel-modes" :disabled="readonly">
      <legend class="form-label">{{ t('labNetwork.cableMode') }}</legend>
      <label v-for="option in MODES" :key="option" class="radio-label">
        <input v-model="mode" type="radio" name="lab-cable-mode" :value="option" :data-testid="`lab-cable-${option}`" />
        {{ t(`labNetwork.${option}`) }}
      </label>
    </fieldset>

    <div v-if="mode === 'access'" class="form-group">
      <label for="lab-cable-vlan">{{ t('labNetwork.vlan') }}</label>
      <input id="lab-cable-vlan" v-model.number="vlan" type="number" min="1" max="4094" class="form-control" :disabled="readonly" data-testid="lab-cable-vlan" />
    </div>
    <div v-if="mode === 'trunk'" class="form-group">
      <label for="lab-cable-tagged">{{ t('labNetwork.taggedVlans') }}</label>
      <input id="lab-cable-tagged" v-model="tagged" type="text" class="form-control" :disabled="readonly" data-testid="lab-cable-tagged" />
      <span class="form-text">{{ t('labNetwork.taggedVlansHint') }}</span>
    </div>
    <span class="ocf-lab-panel-slot text-danger">{{ problem }}</span>

    <div v-if="!readonly" class="ocf-lab-panel-row">
      <button type="button" class="btn btn-sm btn-primary" :disabled="!!problem || !changed" data-testid="lab-cable-save" @click="emit('save', settings!)">
        {{ t('labNetwork.save') }}
      </button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-testid="lab-cable-delete" @click="emit('delete')">
        <i class="fas fa-trash" aria-hidden="true"></i> {{ t('labNetwork.delete') }}
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { formatVlanList, parseVlanList, vlanProblem } from '../../utils/labNetwork'
import type { LabCable } from '../../types/labNetwork'

const props = defineProps<{ cable: LabCable, machineName: string, switchName: string, readonly: boolean }>()
const emit = defineEmits<{ save: [settings: { vlan: number, tagged_vlans: number[] }], delete: [], close: [] }>()

const { t } = useLabNetworkI18n()

const MODES = ['untagged', 'access', 'trunk'] as const
type Mode = typeof MODES[number]

const mode = ref<Mode>('untagged')
const vlan = ref(0)
const tagged = ref('')
watch(() => props.cable, cable => {
  mode.value = cable.vlan ? 'access' : cable.tagged_vlans.length ? 'trunk' : 'untagged'
  vlan.value = cable.vlan || 1
  tagged.value = formatVlanList(cable.tagged_vlans)
}, { immediate: true })

/** What a save sends, or null while the VLANs typed are not valid. */
const settings = computed(() => {
  if (mode.value === 'access') {
    const ok = Number.isInteger(vlan.value) && !vlanProblem(vlan.value, []) && vlan.value > 0
    return ok ? { vlan: vlan.value, tagged_vlans: [] } : null
  }
  if (mode.value === 'trunk') {
    const list = parseVlanList(tagged.value)
    return list && list.length ? { vlan: 0, tagged_vlans: list } : null
  }
  return { vlan: 0, tagged_vlans: [] }
})

const problem = computed(() => {
  if (settings.value) return ''
  return mode.value === 'access' ? t('labNetwork.vlanProblem.range') : t('labNetwork.vlanProblem.list')
})

const changed = computed(() => !!settings.value && (
  settings.value.vlan !== props.cable.vlan || formatVlanList(settings.value.tagged_vlans) !== formatVlanList(props.cable.tagged_vlans)
))
</script>
