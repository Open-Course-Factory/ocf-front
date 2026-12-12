<!--
  A lab's equipment as a list, beside or instead of its drawing: the machines,
  each in its own colour (utils/labNetwork machineColor) with a line about it,
  then the switches, each cable by name, plugged in or cut. The page puts
  its own actions in the slots: the header's, and each machine's.
-->
<template>
  <section class="labinux-equipment" data-testid="lab-equipment">
    <header class="labinux-equipment-head">
      <h3 class="labinux-equipment-title">{{ t('labEquipment.title') }}</h3>
      <div class="labinux-equipment-actions"><slot name="actions" /></div>
    </header>

    <h4 class="labinux-equipment-section" data-testid="lab-equipment-machines-title">
      {{ t('labEquipment.machines') }} <span class="labinux-equipment-count">{{ machines.length }}</span>
    </h4>
    <ul class="labinux-equipment-rows">
      <li
        v-for="machine in machines"
        :key="machine.key"
        class="labinux-equipment-row"
        :class="{ 'is-active': machine.key === activeKey }"
        :style="{ '--machine-color': machine.color, '--machine-text-color': machine.textColor }"
        data-testid="lab-equipment-machine"
      >
        <i class="fas fa-desktop labinux-equipment-icon" aria-hidden="true"></i>
        <span class="labinux-equipment-text">
          <span class="labinux-equipment-name">{{ machine.name }}</span>
          <span v-if="machine.detail" class="labinux-equipment-detail">{{ machine.detail }}</span>
        </span>
        <slot name="machine" :machine="machine" />
      </li>
    </ul>

    <template v-if="switches.length">
      <h4 class="labinux-equipment-section">
        {{ t('labEquipment.switches') }} <span class="labinux-equipment-count">{{ switches.length }}</span>
      </h4>
      <ul class="labinux-equipment-rows">
        <li v-for="sw in switches" :key="sw.key" class="labinux-equipment-row" data-testid="lab-equipment-switch">
          <i :class="sw.kind === 'internet' ? 'fa-globe' : 'fa-network-wired'" class="fas labinux-equipment-icon" aria-hidden="true"></i>
          <span class="labinux-equipment-text">
            <span class="labinux-equipment-name">{{ sw.name }}</span>
            <span class="labinux-equipment-ports" :aria-label="t('labEquipment.cables', { up: upCount(sw), total: sw.cables.length })">
              <template v-for="cable in sw.cables" :key="cable.label">
                <!-- A cable the learner may cut or plug back: pressed while cut.
                     Greyed when it cannot be cut now, still focusable so its title reads. -->
                <button
                  v-if="cable.toggleable"
                  type="button"
                  class="labinux-equipment-port"
                  :class="{ 'is-up': cable.up }"
                  :title="cable.disabledReason ?? cable.label"
                  :aria-disabled="cable.disabledReason ? 'true' : undefined"
                  :aria-label="t(cable.up ? 'labEquipment.cutCable' : 'labEquipment.plugCable', { cable: cable.label })"
                  :aria-pressed="!cable.up"
                  data-testid="lab-equipment-cable"
                  @click="emit('toggle-cable', cable.key!)"
                ><i class="fas fa-fw" :class="cable.up ? 'fa-plug' : 'fa-link-slash'" aria-hidden="true"></i> {{ cable.label }}</button>
                <span v-else class="labinux-equipment-port" :class="{ 'is-up': cable.up }" :title="cable.label">
                  <i class="fas fa-fw" :class="cable.up ? 'fa-plug' : 'fa-link-slash'" aria-hidden="true"></i> {{ cable.label }}
                  <span class="ocf-sr-only">{{ t(cable.up ? 'labEquipment.pluggedIn' : 'labEquipment.cut') }}</span>
                </span>
              </template>
            </span>
          </span>
          <slot name="switch" :switch="sw" />
        </li>
      </ul>
    </template>

    <!-- What a click on the list does, as the drawing says it. -->
    <p v-if="hint" class="labinux-equipment-hint" data-testid="lab-equipment-hint">{{ hint }}</p>
    <footer class="labinux-equipment-foot" data-testid="lab-equipment-footer">
      <span><span class="labinux-equipment-dot" aria-hidden="true"></span>{{ t('labEquipment.linksUp', { n: linksUp }) }}</span>
      <span>{{ t('labEquipment.switchCount', { n: switches.length }) }}</span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLabNetworkI18n } from '../../composables/useLabNetworkI18n'
import type { SwitchKind } from '../../types/labNetwork'

export interface EquipmentMachine { key: string, name: string, color: string, textColor: string, detail?: string }
// A cable on a switch: `toggleable` ones the learner may cut, by `key`;
// `disabledReason` greys one that cannot be cut now, and says why.
export interface EquipmentSwitch { key: string, name: string, kind: SwitchKind, cables: { label: string, up: boolean, key?: string, toggleable?: boolean, disabledReason?: string }[] }

const props = defineProps<{
  machines: EquipmentMachine[]
  switches: EquipmentSwitch[]
  // The machine picked or open: its row stands out.
  activeKey?: string
  hint?: string
}>()

const emit = defineEmits<{ 'toggle-cable': [key: string] }>()

const { t } = useLabNetworkI18n()
const upCount = (sw: EquipmentSwitch) => sw.cables.filter(c => c.up).length
const linksUp = computed(() => props.switches.reduce((n, sw) => n + upCount(sw), 0))
</script>

<style scoped>
.labinux-equipment {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  min-height: 0;
  padding: var(--spacing-sm);
  overflow-y: auto;
  background: var(--color-bg-secondary);
}

.labinux-equipment-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
}

.labinux-equipment-title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.labinux-equipment-actions {
  display: flex;
  gap: var(--spacing-xs);
}

.labinux-equipment-section {
  margin: var(--spacing-sm) 0 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.labinux-equipment-count {
  margin-left: var(--spacing-xs);
  color: var(--color-text-secondary);
}

.labinux-equipment-rows {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-equipment-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.labinux-equipment-row.is-active {
  border-color: var(--color-purple);
  box-shadow: 0 0 0 2px var(--color-purple-bg);
}

.labinux-equipment-icon {
  flex: 0 0 auto;
  width: 1.5rem;
  text-align: center;
  font-size: 1.1rem;
  color: var(--machine-color, var(--color-text-secondary));
}

.labinux-equipment-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.labinux-equipment-name {
  font-weight: var(--font-weight-bold);
  color: var(--machine-text-color, var(--color-text-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.labinux-equipment-detail {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.labinux-equipment-ports {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-top: 3px;
}

/* A cable by name, its state by an icon and its border as well as its colour:
   plugged in is filled, cut is dashed (as on the drawing). */
.labinux-equipment-port {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 var(--spacing-xs);
  border: 1px dashed var(--color-border-medium);
  border-radius: var(--border-radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font-size: var(--font-size-xs);
  line-height: 1.6;
}

button.labinux-equipment-port {
  cursor: pointer;
}

button.labinux-equipment-port[aria-disabled="true"] {
  opacity: 0.4;
  cursor: not-allowed;
}
button.labinux-equipment-port:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.labinux-equipment-port.is-up {
  border-style: solid;
  border-color: var(--color-success);
  background: var(--color-success-bg);
  color: var(--color-text-primary);
}

.labinux-equipment-hint {
  margin: var(--spacing-xs) 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.labinux-equipment-foot {
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: var(--spacing-sm);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.labinux-equipment-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: var(--spacing-xs);
  border-radius: 50%;
  background: var(--color-success);
}
</style>
