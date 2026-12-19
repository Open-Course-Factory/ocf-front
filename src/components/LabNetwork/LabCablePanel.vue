<!--
  The panel of a cable picked on the drawing: the side each end is drawn on;
  untagged, an access VLAN or a trunk of tagged VLANs, never both; delete it.
-->
<template>
  <aside class="labinux-lab-panel" data-testid="lab-panel-cable">
    <header class="labinux-lab-panel-head">
      <strong>{{ t('labNetwork.cable') }}: {{ machineName }} {{ cable.port }} → {{ switchName }}</strong>
      <button type="button" class="btn btn-sm btn-link" :aria-label="t('labNetwork.close')" @click="emit('close')">
        <X :size="16" aria-hidden="true" />
      </button>
    </header>

    <!-- Each saved as chosen, as a drop on the drawing is. -->
    <div class="labinux-lab-panel-sides">
      <div v-for="end in ends" :key="end.key" class="form-group">
        <label :for="`lab-cable-${end.key}`">{{ t('labNetwork.sideOn', { device: end.device }) }}</label>
        <select
          :id="`lab-cable-${end.key}`"
          class="form-control"
          :value="cable[end.key] ?? ''"
          :disabled="readonly"
          :data-testid="`lab-cable-side-${end.kind}`"
          @change="emit('sides', { [end.key]: ($event.target as HTMLSelectElement).value as CableSide | '' })"
        >
          <option value="">{{ t('labNetwork.sideAutomatic', { side: t(`labNetwork.side.${facing[end.kind]}`).toLowerCase() }) }}</option>
          <option v-for="side in CABLE_SIDES" :key="side" :value="side">{{ t(`labNetwork.side.${side}`) }}</option>
        </select>
      </div>
    </div>

    <fieldset class="form-group labinux-lab-panel-modes" :disabled="readonly">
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
    <span class="labinux-lab-panel-slot text-danger">{{ problem }}</span>

    <div v-if="!readonly" class="labinux-lab-panel-row">
      <button type="button" class="btn btn-sm btn-primary" :disabled="!!problem || !changed" data-testid="lab-cable-save" @click="emit('save', settings!)">
        {{ t('labNetwork.save') }}
      </button>
      <button type="button" class="btn btn-sm btn-outline-danger" data-testid="lab-cable-delete" @click="emit('delete')">
        <Trash2 :size="16" aria-hidden="true" /> {{ t('labNetwork.delete') }}
      </button>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { Trash2, X } from 'lucide-vue-next'
import { computed, ref, watch } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import { CABLE_SIDES, formatVlanList, parseVlanList, vlanProblem } from '../../utils/labNetwork'
import type { CableSide, LabCable } from '../../types/labNetwork'

const props = defineProps<{
  cable: LabCable
  machineName: string
  switchName: string
  // The side automatic draws each end on (utils/labNetwork sideFacing).
  facing: { machine: CableSide, switch: CableSide }
  readonly: boolean
}>()
const emit = defineEmits<{ sides: [sides: Pick<LabCable, 'machine_side' | 'switch_side'>], save: [settings: { vlan: number, tagged_vlans: number[] }], delete: [], close: [] }>()

const { t } = useLabNetworkI18n()

const ends = computed(() => [
  { kind: 'machine' as const, key: 'machine_side' as const, device: props.machineName },
  { kind: 'switch' as const, key: 'switch_side' as const, device: props.switchName }
])

const MODES = ['untagged', 'access', 'trunk'] as const
type Mode = typeof MODES[number]

const mode = ref<Mode>('untagged')
const vlan = ref(0)
const tagged = ref('')
// Not at each change of the cable: a side saved leaves the VLANs being typed.
watch([() => props.cable.id, () => props.cable.vlan, () => formatVlanList(props.cable.tagged_vlans)], () => {
  const { cable } = props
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
