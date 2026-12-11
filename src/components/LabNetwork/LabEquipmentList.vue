<!--
  A lab's equipment as a list, beside or instead of its drawing: the machines,
  each in its own colour (utils/labNetwork machineColor) with a line about it,
  then the switches, one square per cable, lit when plugged in. The page puts
  its own actions in the slots: the header's, and each machine's.
-->
<template>
  <section class="ocf-equipment" data-testid="lab-equipment">
    <header class="ocf-equipment-head">
      <h3 class="ocf-equipment-title">{{ t('labEquipment.title') }}</h3>
      <div class="ocf-equipment-actions"><slot name="actions" /></div>
    </header>

    <h4 class="ocf-equipment-section" data-testid="lab-equipment-machines-title">
      {{ t('labEquipment.machines') }} <span class="ocf-equipment-count">{{ machines.length }}</span>
    </h4>
    <ul class="ocf-equipment-rows">
      <li
        v-for="machine in machines"
        :key="machine.key"
        class="ocf-equipment-row"
        :class="{ 'is-active': machine.key === activeKey }"
        :style="{ '--machine-color': machine.color, '--machine-text-color': machine.textColor }"
        data-testid="lab-equipment-machine"
      >
        <i class="fas fa-desktop ocf-equipment-icon" aria-hidden="true"></i>
        <span class="ocf-equipment-text">
          <span class="ocf-equipment-name">{{ machine.name }}</span>
          <span v-if="machine.detail" class="ocf-equipment-detail">{{ machine.detail }}</span>
        </span>
        <slot name="machine" :machine="machine" />
      </li>
    </ul>

    <template v-if="switches.length">
      <h4 class="ocf-equipment-section">
        {{ t('labEquipment.switches') }} <span class="ocf-equipment-count">{{ switches.length }}</span>
      </h4>
      <ul class="ocf-equipment-rows">
        <li v-for="sw in switches" :key="sw.key" class="ocf-equipment-row" data-testid="lab-equipment-switch">
          <i :class="sw.kind === 'internet' ? 'fa-globe' : 'fa-network-wired'" class="fas ocf-equipment-icon" aria-hidden="true"></i>
          <span class="ocf-equipment-text">
            <span class="ocf-equipment-name">{{ sw.name }}</span>
            <span class="ocf-equipment-ports" :aria-label="t('labEquipment.cables', { up: upCount(sw), total: sw.cables.length })">
              <template v-for="cable in sw.cables" :key="cable.label">
                <!-- A cable the learner may cut or plug back: pressed while cut.
                     Greyed when it cannot be cut now, still focusable so its title reads. -->
                <button
                  v-if="cable.toggleable"
                  type="button"
                  class="ocf-equipment-port"
                  :class="{ 'is-up': cable.up }"
                  :title="cable.disabledReason ?? cable.label"
                  :aria-disabled="cable.disabledReason ? 'true' : undefined"
                  :aria-label="t(cable.up ? 'labEquipment.cutCable' : 'labEquipment.plugCable', { cable: cable.label })"
                  :aria-pressed="!cable.up"
                  data-testid="lab-equipment-cable"
                  @click="emit('toggle-cable', cable.key!)"
                ></button>
                <span v-else class="ocf-equipment-port" :class="{ 'is-up': cable.up }" :title="cable.label"></span>
              </template>
            </span>
          </span>
          <slot name="switch" :switch="sw" />
        </li>
      </ul>
    </template>

    <footer class="ocf-equipment-foot" data-testid="lab-equipment-footer">
      <span><span class="ocf-equipment-dot" aria-hidden="true"></span>{{ t('labEquipment.linksUp', { n: linksUp }) }}</span>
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
}>()

const emit = defineEmits<{ 'toggle-cable': [key: string] }>()

const { t } = useLabNetworkI18n()
const upCount = (sw: EquipmentSwitch) => sw.cables.filter(c => c.up).length
const linksUp = computed(() => props.switches.reduce((n, sw) => n + upCount(sw), 0))
</script>

<style scoped>
.ocf-equipment {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  min-height: 0;
  padding: var(--spacing-sm);
  overflow-y: auto;
  background: var(--color-bg-secondary);
}

.ocf-equipment-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
}

.ocf-equipment-title {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-equipment-actions {
  display: flex;
  gap: var(--spacing-xs);
}

.ocf-equipment-section {
  margin: var(--spacing-sm) 0 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.ocf-equipment-count {
  margin-left: var(--spacing-xs);
  color: var(--color-text-secondary);
}

.ocf-equipment-rows {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-equipment-row {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.ocf-equipment-row.is-active {
  border-color: var(--color-purple);
  box-shadow: 0 0 0 2px var(--color-purple-bg);
}

.ocf-equipment-icon {
  flex: 0 0 auto;
  width: 1.5rem;
  text-align: center;
  font-size: 1.1rem;
  color: var(--machine-color, var(--color-text-secondary));
}

.ocf-equipment-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.ocf-equipment-name {
  font-weight: var(--font-weight-bold);
  color: var(--machine-text-color, var(--color-text-primary));
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ocf-equipment-detail {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.ocf-equipment-ports {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
  margin-top: 3px;
}

.ocf-equipment-port {
  width: 10px;
  height: 10px;
  border-radius: 2px;
  background: var(--color-border-medium);
}

button.ocf-equipment-port {
  width: 14px;
  height: 14px;
  padding: 0;
  border: none;
  cursor: pointer;
}

button.ocf-equipment-port[aria-disabled="true"] {
  opacity: 0.4;
  cursor: not-allowed;
}
button.ocf-equipment-port:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.ocf-equipment-port.is-up {
  background: var(--color-success);
}

.ocf-equipment-foot {
  display: flex;
  justify-content: space-between;
  margin-top: auto;
  padding-top: var(--spacing-sm);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.ocf-equipment-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-right: var(--spacing-xs);
  border-radius: 50%;
  background: var(--color-success);
}
</style>
