<!--
  Step 4: the machine's network ports, eth0 to ethN, each with an optional
  role. They name what a later multi-machine lab plugs where.
-->
<template>
  <div>
    <p class="form-text">{{ t('machineTemplates.portsHint') }}</p>

    <div v-for="(port, index) in draft.ports" :key="port.name" class="list-item-card" :data-testid="`template-port-${index}`">
      <div class="item-info">
        <div class="form-row">
          <div class="form-group">
            <span class="form-label">{{ port.name }}</span>
          </div>
          <div class="form-group">
            <label :for="`template-port-role-${index}`">{{ t('machineTemplates.portRole') }}</label>
            <select :id="`template-port-role-${index}`" v-model="port.role" class="form-control">
              <option :value="undefined">{{ t('machineTemplates.portRoleNone') }}</option>
              <option v-for="role in ROLES" :key="role" :value="role">{{ t(`machineTemplates.role.${role}`) }}</option>
            </select>
          </div>
        </div>
      </div>
      <div class="item-actions">
        <!-- Only the last port goes, so the others keep their names. -->
        <button
          v-if="index === draft.ports.length - 1"
          type="button"
          class="btn btn-sm btn-outline-danger"
          @click="draft.ports.pop()"
        >
          {{ t('machineTemplates.removePort') }}
        </button>
      </div>
    </div>

    <button type="button" class="btn btn-sm btn-outline-primary" data-testid="template-add-port" @click="draft.ports.push({ name: `eth${draft.ports.length}` })">
      <Plus :size="16" aria-hidden="true" /> {{ t('machineTemplates.addPort') }}
    </button>
  </div>
</template>

<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { computed } from 'vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import type { MachineTemplate, PortRole } from '../../types/machineTemplate'

const props = defineProps<{ draft: MachineTemplate }>()
const { t } = useMachineTemplateI18n()
const draft = computed(() => props.draft)

const ROLES: PortRole[] = ['wan', 'lan', 'mgmt']
</script>
