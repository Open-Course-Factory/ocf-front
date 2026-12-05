<!--
  What a machine in the learner's browser shows: a terminal, a desktop or
  nothing, the desktop's apps and how it boots. Shared by the lab editor and
  the machine template builder; mutates `model` in place, as the lab editor's
  fields do.
-->
<template>
  <div class="ocf-machine-display-fields">
    <div class="form-group">
      <label for="scenario-machine-display">{{ t('scenarioEditor.machineDisplay') }}</label>
      <select id="scenario-machine-display" v-model="machineDisplay" class="form-control" data-testid="scenario-machine-display">
        <option value="terminal">{{ t('scenarioEditor.machineDisplayTerminal') }}</option>
        <!-- Switch off: a desktop machine keeps its value; ocf-core, not this form, hides it from learners. -->
        <!-- Only a machine in the browser can show a desktop. -->
        <option v-if="inBrowser && (desktopEnabled || machineDisplay === 'desktop')" value="desktop" :disabled="!desktopEnabled">{{ t('scenarioEditor.machineDisplayDesktop') }}</option>
        <option value="none">{{ t('scenarioEditor.machineDisplayNone') }}</option>
      </select>
      <span v-if="inBrowser" class="form-hint">{{ t('scenarioEditor.machineDisplayHint') }}</span>
      <span v-if="!desktopEnabled && machineDisplay === 'desktop'" class="form-hint" data-testid="scenario-machine-display-off">{{ said('machineDisplayDesktopOff') }}</span>
    </div>

    <!-- What the desktop offers to install, from the platform's list: a
         work machine shows only what the lab needs. -->
    <div v-if="inBrowser && machineDisplay === 'desktop'" class="form-group ocf-checkbox-list">
      <label>{{ t('scenarioEditor.machineApps') }}</label>
      <p class="ocf-checkbox-list-hint">{{ t('scenarioEditor.machineAppsHint') }}</p>
      <div class="ocf-checkbox-list-options">
        <label v-for="app in allowedMachineApps" :key="app" class="ocf-checkbox-list-option">
          <input
            type="checkbox"
            :checked="offeredMachineApps.includes(app)"
            :data-testid="`scenario-machine-app-${app}`"
            @change="toggleMachineApp(app, ($event.target as HTMLInputElement).checked)"
          />
          <span>{{ app }}</span>
        </label>
      </div>
    </div>

    <!-- How the desktop's machine boots, where the lab needs other than the
         platform's settings. -->
    <details v-if="inBrowser && machineDisplay === 'desktop'" class="form-group ocf-machine-boot" data-testid="scenario-machine-boot">
      <summary>{{ t('scenarioEditor.machineBoot') }}</summary>
      <p class="form-hint">{{ said('machineBootHint') }}</p>
      <div v-for="key in MACHINE_BOOT_FLAGS" :key="key" class="form-group">
        <label :for="`scenario-machine-boot-${key}`">{{ machineBootFlagLabel(key) }}</label>
        <select
          :id="`scenario-machine-boot-${key}`"
          class="form-control"
          :value="machineBootChoice(key)"
          :data-testid="`scenario-machine-boot-${key}`"
          @change="setMachineBootChoice(key, ($event.target as HTMLSelectElement).value as BootChoice)"
        >
          <option value="default">{{ t('scenarioEditor.machineBootDefault') }}</option>
          <option value="on">{{ t('scenarioEditor.machineBootOn') }}</option>
          <option value="off">{{ t('scenarioEditor.machineBootOff') }}</option>
        </select>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import axios from 'axios'
import { useScenarioEditorI18n } from '../../composables/useScenarioEditorI18n'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { MACHINE_BOOT_FLAGS, useMachineBootFlagLabel, type MachineBootFlag } from '../../composables/useMachineBootFlags'

const props = defineProps<{
  // machine_display, machine_apps and machine_boot, mutated in place.
  model: Record<string, any>
  // Whether runs may happen in the learner's browser: only there is a desktop possible.
  inBrowser: boolean
  // Whose machine this is, for the sentences that name it.
  subject?: 'lab' | 'template'
}>()

const { t } = useScenarioEditorI18n()
const { t: tTemplate } = useMachineTemplateI18n()
const said = (key: 'machineBootHint' | 'machineDisplayDesktopOff') =>
  props.subject === 'template' ? tTemplate(`machineTemplates.${key}`) : t(`scenarioEditor.${key}`)
// The parent's object, mutated in place as the lab editor's fields always were.
const model = computed(() => props.model)
const desktopEnabled = useFeatureFlags().createReactiveFlag('local_machine_desktop')

// Terminal, desktop (a machine in the browser only) or nothing (a lab of
// quizzes only). Empty is the terminal.
const machineDisplay = computed<'terminal' | 'desktop' | 'none'>({
  get: () => {
    const display = model.value.machine_display
    return display === 'desktop' || display === 'none' ? display : 'terminal'
  },
  set: v => { model.value.machine_display = v }
})

/** The stored machine_apps JSON array, as a list. Unparseable reads as none. */
const offeredMachineApps = computed<string[]>(() => {
  try {
    const parsed = JSON.parse(model.value.machine_apps || '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
})

// The platform's list (GET /scenarios/local-machine-apps): ocf-core owns it and
// refuses any other id on save, so the editor never keeps a copy.
const allowedMachineApps = ref<string[]>([])
watch(
  () => props.inBrowser,
  async inBrowser => {
    if (!inBrowser || allowedMachineApps.value.length) return
    // Unreachable list: no boxes, and the machine keeps the apps it has.
    const { data } = await axios.get<{ apps: string[] }>('/scenarios/local-machine-apps').catch(() => ({ data: { apps: [] } }))
    allowedMachineApps.value = data.apps
  },
  { immediate: true }
)

function toggleMachineApp(app: string, checked: boolean) {
  const next = checked
    ? allowedMachineApps.value.filter(a => offeredMachineApps.value.includes(a) || a === app)
    : offeredMachineApps.value.filter(a => a !== app)
  model.value.machine_apps = next.length ? JSON.stringify(next) : ''
}

// The boot settings a desktop machine overrides: machine_boot, a JSON object
// sent as a string as machine_apps is, holding only the keys the author set;
// the others take the platform's (UnkernelIntegration.vue). The kernel
// command line is not offered: it stays the platform administrators'.
const machineBootFlagLabel = useMachineBootFlagLabel()
type BootChoice = 'default' | 'on' | 'off'

/** The stored overrides. Unparseable reads as none. */
const machineBootOverrides = computed<Record<string, unknown>>(() => {
  try {
    const parsed = JSON.parse(model.value.machine_boot || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
})

function machineBootChoice(key: MachineBootFlag): BootChoice {
  const value = machineBootOverrides.value[key]
  return typeof value === 'boolean' ? (value ? 'on' : 'off') : 'default'
}

function setMachineBootChoice(key: MachineBootFlag, choice: BootChoice) {
  const next = { ...machineBootOverrides.value }
  if (choice === 'default') delete next[key]
  else next[key] = choice === 'on'
  model.value.machine_boot = Object.keys(next).length ? JSON.stringify(next) : ''
}
</script>

<style scoped>
.ocf-machine-display-fields {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

/* The lab modal's hint, which the template builder shows the same. */
.form-hint {
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  font-style: italic;
}

.ocf-machine-boot > summary {
  cursor: pointer;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}
</style>
