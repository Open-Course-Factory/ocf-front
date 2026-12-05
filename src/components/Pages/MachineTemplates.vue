<!--
  The machine templates an author can use: the public starter set first, then
  their organizations' templates, filtered by kind.
-->
<template>
  <div class="ocf-mt-page">
    <header class="ocf-mt-page-header">
      <div>
        <h1>{{ t('machineTemplates.pageTitle') }}</h1>
        <p class="text-muted">{{ t('machineTemplates.pageIntro') }}</p>
      </div>
      <router-link to="/machine-templates/new" class="btn btn-primary" data-testid="template-new">
        <i class="fas fa-plus" aria-hidden="true"></i> {{ t('machineTemplates.newTemplate') }}
      </router-link>
    </header>

    <div class="form-group ocf-mt-filter">
      <label for="template-kind-filter">{{ t('machineTemplates.filterKind') }}</label>
      <select id="template-kind-filter" v-model="kindFilter" class="form-control" data-testid="template-kind-filter">
        <option value="">{{ t('machineTemplates.allKinds') }}</option>
        <option v-for="k in TEMPLATE_KINDS" :key="k" :value="k">{{ t(`machineTemplates.kind.${k}`) }}</option>
      </select>
      <!-- Each lab carries its own template: listed only on request. -->
      <label class="checkbox-label ocf-mt-show-lab-owned">
        <input v-model="showLabOwned" type="checkbox" data-testid="template-show-lab-owned" />
        {{ t('machineTemplates.showLabOwned') }}
      </label>
    </div>

    <p v-if="loadError" class="text-danger" role="alert">{{ loadError }}</p>

    <EmptyState
      v-if="!store.isLoading && !loadError && !shown.length"
      icon-class="fas fa-server"
      :title="t('machineTemplates.emptyTitle')"
      :description="t('machineTemplates.emptyDescription')"
    />

    <section v-for="group in groups" :key="group.key" class="ocf-mt-group" :data-testid="`template-group-${group.key}`">
      <h2>{{ group.label }}</h2>
      <div class="ocf-mt-grid">
        <div v-for="template in group.templates" :key="template.id" class="ocf-mt-card-wrap">
          <router-link
            :to="`/machine-templates/${template.id}`"
            class="entity-card ocf-mt-card"
            :data-testid="`template-card-${template.name}`"
          >
            <div class="ocf-mt-card-head">
              <i :class="KIND_ICONS[template.kind] || 'fas fa-server'" aria-hidden="true"></i>
              <strong>{{ template.title || template.name }}</strong>
              <span v-if="template.frozen_at" class="badge badge-secondary">{{ t('machineTemplates.frozen') }}</span>
              <span v-if="template.builds?.some(b => b.status === 'ready')" class="badge badge-success" data-testid="template-prebuilt">{{ t('machineTemplates.prebuilt') }}</span>
            </div>
            <p v-if="template.description" class="ocf-mt-card-desc">{{ template.description }}</p>
            <div class="ocf-mt-card-runtimes">
              <span class="text-muted">{{ t(`machineTemplates.kind.${template.kind}`) }}</span>
              <span v-if="template.compatible_instance_types?.length" class="text-muted">· {{ distributionLabel(distributions, template.compatible_instance_types[0].instance_type) }}</span>
              <span class="text-muted">· {{ t('machineTemplates.runsInLabel') }}</span>
              <span v-for="runtime in templateRuntimes(template)" :key="runtime" class="badge badge-primary">
                {{ t(`machineTemplates.runtime.${runtime}`) }}
              </span>
            </div>
          </router-link>
          <!-- Over the card, not inside its link: a button may not sit in an <a>.
               Public templates are deleted from the editor, after unlocking. -->
          <button
            v-if="canEditTemplate(template) && !template.is_public"
            type="button"
            class="btn btn-sm btn-link text-danger ocf-mt-card-delete"
            :title="t('machineTemplates.delete')"
            :aria-label="t('machineTemplates.delete')"
            :data-testid="`template-delete-${template.name}`"
            @click="deleting = template"
          >
            <i class="fas fa-trash" aria-hidden="true"></i>
          </button>
        </div>
      </div>
    </section>

    <MachineTemplateDeleteDialog
      v-if="deleting?.id"
      :template-id="deleting.id"
      :title="deleting.title || deleting.name"
      @deleted="forget(deleting.id)"
      @close="deleting = null"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import EmptyState from '../Common/EmptyState.vue'
import MachineTemplateDeleteDialog from '../MachineTemplates/MachineTemplateDeleteDialog.vue'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { useOrganizationsStore } from '../../stores/organizations'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { canEditTemplate, distributionLabel, templateRuntimes } from '../../utils/machineTemplateRules'
import { terminalService } from '../../services/domain/terminal/terminalService'
import type { Distribution } from '../../types/terminal'
import { TEMPLATE_KINDS, type MachineTemplate, type TemplateKind } from '../../types/machineTemplate'

const { t } = useMachineTemplateI18n()
const store = useMachineTemplatesStore()

const KIND_ICONS: Record<TemplateKind, string> = {
  server: 'fas fa-server',
  client: 'fas fa-desktop',
  router: 'fas fa-route',
  switch: 'fas fa-network-wired',
  storage: 'fas fa-hdd',
  firewall: 'fas fa-shield-alt'
}

const kindFilter = ref<TemplateKind | ''>('')
const loadError = ref('')

const showLabOwned = ref(false)

const deleting = ref<MachineTemplate | null>(null)
function forget(id: string) {
  const index = store.entities.findIndex((tp: MachineTemplate) => tp.id === id)
  if (index >= 0) store.entities.splice(index, 1)
  deleting.value = null
}

const shown = computed(() => (store.entities as MachineTemplate[])
  .filter(template => showLabOwned.value || !template.lab_owned)
  .filter(template => !kindFilter.value || template.kind === kindFilter.value))

// The public starter set first, then one group per owning organization.
const groups = computed(() => {
  const organizations = useOrganizationsStore().userOrganizations || []
  const ownerIds = [...new Set(shown.value.filter(tp => !tp.is_public).map(tp => tp.organization_id || ''))]
  return [
    { key: 'public', label: t('machineTemplates.publicGroup'), templates: shown.value.filter(tp => tp.is_public) },
    ...ownerIds.map(id => {
      const organization = organizations.find(o => o.id === id)
      return {
        key: id || 'none',
        label: organization?.display_name || organization?.name || t('machineTemplates.orgGroup'),
        templates: shown.value.filter(tp => !tp.is_public && (tp.organization_id || '') === id)
      }
    })
  ].filter(group => group.templates.length)
})

// Names only: a card shows the template's key while this is missing.
const distributions = ref<Distribution[]>([])
terminalService.getDistributions().then(list => { distributions.value = list }, () => {})

// Started in setup, not on mount: the store says it is loading before the
// first render, so the empty state never flashes.
store.loadTemplates().catch(() => {
  loadError.value = t('machineTemplates.loadError')
})
</script>

<style scoped>
.ocf-mt-page {
  padding: var(--spacing-lg);
}

.ocf-mt-page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: var(--spacing-lg);
  margin-bottom: var(--spacing-lg);
}

.ocf-mt-page-header h1 {
  margin: 0 0 var(--spacing-xs);
  font-size: var(--font-size-2xl);
  color: var(--color-text-primary);
}

.ocf-mt-filter {
  max-width: 16rem;
}

.ocf-mt-show-lab-owned {
  margin-top: var(--spacing-sm);
}

.ocf-mt-group h2 {
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  margin: var(--spacing-lg) 0 var(--spacing-md);
}

.ocf-mt-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
  gap: var(--spacing-md);
}

.ocf-mt-card-wrap {
  position: relative;
  display: flex;
}

.ocf-mt-card-wrap > .ocf-mt-card {
  flex: 1;
}

.ocf-mt-card-delete {
  position: absolute;
  top: var(--spacing-sm);
  right: var(--spacing-sm);
}

.ocf-mt-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  text-decoration: none;
}

.ocf-mt-card:hover {
  border-color: var(--color-primary);
}

.ocf-mt-card-head {
  display: flex;
  /* Room for the delete button laid over the corner. */
  padding-right: var(--spacing-xl);
  align-items: center;
  gap: var(--spacing-sm);
}

.ocf-mt-card-head i {
  color: var(--color-primary);
}

.ocf-mt-card-desc {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.ocf-mt-card-runtimes {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
}
</style>
