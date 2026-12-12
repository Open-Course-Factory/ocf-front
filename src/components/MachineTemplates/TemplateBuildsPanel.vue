<!--
  Each terminal server's build of a template with Prebuild on, under the test
  terminal: its state, ocf-core's message, and what the setup script printed.
  Asked again every few seconds while a server is still building.
-->
<template>
  <section class="labinux-mt-builds" data-testid="template-builds">
    <h3 class="form-label">{{ t('machineTemplates.builds') }}</h3>
    <p v-if="!setupScript.trim()" class="form-text" data-testid="template-builds-nothing">{{ t('machineTemplates.buildsNothing') }}</p>
    <!-- Reserved: a line that is always there, so a load or a problem never moves the list. -->
    <p v-else-if="!builds.length || failed" class="form-text" :class="{ 'text-danger': failed }">
      {{ failed ? t('machineTemplates.buildsLoadError') : t('machineTemplates.buildsLoading') }}
    </p>
    <ul v-if="setupScript.trim()" class="labinux-mt-builds-list">
      <li v-for="build in builds" :key="build.backend" data-testid="template-build">
        <span class="labinux-mt-build-backend">{{ build.backend }}</span>
        <span class="badge" :class="BADGES[build.status]">{{ t(`machineTemplates.buildStatus.${build.status}`) }}</span>
        <span v-if="build.message" class="form-text">{{ build.message }}</span>
        <details v-if="build.output" class="labinux-mt-build-output" data-testid="template-build-output">
          <summary>{{ t('machineTemplates.buildOutput') }}</summary>
          <pre>{{ build.output }}</pre>
        </details>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import type { TemplateBuild, TemplateBuildStatus } from '../../types/machineTemplate'

const props = defineProps<{
  templateId: string
  // The saved setup script: an empty one never builds.
  setupScript: string
}>()

const POLL_MS = 5000
const BADGES: Record<TemplateBuildStatus, string> = {
  building: 'badge-warning',
  ready: 'badge-success',
  error: 'badge-danger',
  unsupported: 'badge-secondary'
}

const { t } = useMachineTemplateI18n()
const store = useMachineTemplatesStore()
const builds = ref<TemplateBuild[]>([])
const failed = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined
// Set when the panel leaves: an answer still on its way asks no more.
let left = false

async function refresh() {
  try {
    builds.value = await store.getBuilds(props.templateId)
    failed.value = false
  } catch {
    failed.value = true
    return
  }
  if (!left && builds.value.some(b => b.status === 'building')) timer = setTimeout(refresh, POLL_MS)
}

function stop() {
  left = true
  clearTimeout(timer)
}

// The editor mounts the panel anew after each save, which starts new builds.
onMounted(() => {
  if (props.setupScript.trim()) refresh()
})
onBeforeUnmount(stop)
</script>

<style scoped>
.labinux-mt-builds-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-mt-builds-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
}

.labinux-mt-build-backend {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-mt-build-output {
  flex-basis: 100%;
}

.labinux-mt-build-output pre {
  max-height: 240px;
  margin: var(--spacing-xs) 0 0;
  padding: var(--spacing-sm);
  overflow: auto;
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  white-space: pre-wrap;
}
</style>
