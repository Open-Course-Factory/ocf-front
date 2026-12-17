<!--
  The machine templates an author can use: the public starter set first, then
  their organizations' templates, in the rows of every list of machines.
-->
<template>
  <div class="labinux-mt-page">
    <PageHeader :title="t('machineTemplates.pageTitle')" :intro="t('machineTemplates.pageIntro')">
      <Button to="/machine-templates/new" variant="primary" data-testid="template-new">
        <Plus :size="18" aria-hidden="true" /> {{ t('machineTemplates.newTemplate') }}
      </Button>
    </PageHeader>

    <TabStrip v-model="activeTab" :tabs="tabs" :aria-label="t('machineTemplates.pageTitle')" />

    <div v-if="activeTab === 'library'" id="panel-library" class="labinux-mt-panel" role="tabpanel" aria-labelledby="tab-library">
      <div class="labinux-mt-tools">
        <input
          v-model="search"
          type="search"
          class="form-control"
          :aria-label="t('machineTemplates.search')"
          :placeholder="t('machineTemplates.search')"
          data-testid="template-search"
        />
        <!-- Each lab carries its own template: listed only on request. -->
        <label class="checkbox-label">
          <input v-model="showLabOwned" type="checkbox" data-testid="template-show-lab-owned" />
          {{ t('machineTemplates.showLabOwned') }}
        </label>
      </div>
      <FilterChips v-if="ready" v-model="type" :options="types" :label="t('machineTemplates.type')" show-label />

      <p v-if="loadError" class="text-danger" role="alert">{{ loadError }}</p>

      <EmptyState
        v-if="ready && !loadError && !owners.length"
        icon-class="fas fa-server"
        :title="listed.length ? t('machineTemplates.noMatchTitle') : t('machineTemplates.emptyTitle')"
        :description="listed.length ? t('machineTemplates.noMatch') : t('machineTemplates.emptyDescription')"
      />

      <section v-for="owner in owners" :key="owner.key" class="labinux-mt-owner" :data-testid="`template-group-${owner.key}`">
        <h2>{{ owner.label }}</h2>
        <RowList>
          <ListRow
            v-for="template in owner.templates"
            :key="template.id"
            :title="template.title || template.name"
            :description="template.description"
            :details="detailsOf(template)"
            :data-testid="`template-card-${template.name}`"
          >
            <template #lead><i class="labinux-mt-icon" :class="TEMPLATE_KIND_ICONS[template.kind] || 'fas fa-server'" aria-hidden="true"></i></template>
            <template #badges>
              <span v-if="template.frozen_at" class="badge badge-secondary">{{ t('machineTemplates.frozen') }}</span>
              <span v-if="template.builds?.some(b => b.status === 'ready')" class="badge badge-success" data-testid="template-prebuilt">{{ t('machineTemplates.prebuilt') }}</span>
            </template>
            <template #action>
              <Button :to="`/machine-templates/${template.id}`" variant="outline-primary" :data-testid="`template-open-${template.name}`">
                {{ canEditTemplate(template) ? t('machineTemplates.edit') : t('machineTemplates.view') }}
              </Button>
            </template>
            <!-- Public templates are deleted from the editor, after unlocking. -->
            <template v-if="canEditTemplate(template) && !template.is_public" #menu>
              <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" :data-testid="`template-delete-${template.name}`" @click="deleting = template">
                {{ t('machineTemplates.deleteShort') }}
              </button>
            </template>
          </ListRow>
        </RowList>
      </section>
    </div>
    <MachineTemplateUnusedList
      v-else
      id="panel-unused"
      class="labinux-mt-panel"
      role="tabpanel"
      aria-labelledby="tab-unused"
      :distributions="distributions"
      @promoted="reloadLibrary"
    />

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
import { Plus } from 'lucide-vue-next'
import EmptyState from '../Common/EmptyState.vue'
import FilterChips from '../Common/FilterChips.vue'
import ListRow from '../Common/ListRow.vue'
import PageHeader from '../Common/PageHeader.vue'
import RowList from '../Common/RowList.vue'
import TabStrip from '../Common/TabStrip.vue'
import MachineTemplateUnusedList from '../MachineTemplates/MachineTemplateUnusedList.vue'
import MachineTemplateDeleteDialog from '../MachineTemplates/MachineTemplateDeleteDialog.vue'
import Button from '../UI/Button.vue'
import { useMachineTemplatesStore } from '../../stores/machineTemplates'
import { useOrganizationsStore } from '../../stores/organizations'
import { useMachineTemplateI18n } from '../../composables/useMachineTemplateI18n'
import { TEMPLATE_KIND_ICONS, canEditTemplate, distributionLabel, templateRuntimes } from '../../utils/machineTemplateRules'
import { categoryFilters, categoryLabel, groupByCategory, matchesSearch } from '../../utils/machineTemplateCatalogue'
import { useMachineTemplateCategoriesStore } from '../../stores/machineTemplateCategories'
import { terminalService } from '../../services/domain/terminal/terminalService'
import type { Distribution } from '../../types/terminal'
import type { MachineTemplate } from '../../types/machineTemplate'
import { organizationName } from '../../utils/organizationName'

const { t, locale } = useMachineTemplateI18n()
const store = useMachineTemplatesStore()
const categoriesStore = useMachineTemplateCategoriesStore()

const ALL = 'all'
const search = ref('')
// ALL, or a category's id ('' for the templates without one).
const type = ref(ALL)
// The library, or the templates no lab runs on any more (the managers' view).
const activeTab = ref<'library' | 'unused'>('library')
const tabs = computed(() => [
  { key: 'library', label: t('machineTemplates.libraryTab') },
  { key: 'unused', label: t('machineTemplates.unusedTab') }
])
const loadError = ref('')

const showLabOwned = ref(false)

const deleting = ref<MachineTemplate | null>(null)
function forget(id: string) {
  const index = store.entities.findIndex((tp: MachineTemplate) => tp.id === id)
  if (index >= 0) store.entities.splice(index, 1)
  deleting.value = null
}

const listed = computed(() => (store.entities as MachineTemplate[]).filter(template => showLabOwned.value || !template.lab_owned))
const inCategories = (templates: MachineTemplate[]) => groupByCategory(templates, categoriesStore.orderedCategories)
const found = computed(() => inCategories(listed.value.filter(template => matchesSearch(template, search.value))))
const types = computed(() => {
  const categories = categoryFilters(inCategories(listed.value), found.value, locale.value, t('machineTemplates.uncategorised'))
  return [{ value: ALL, label: t('machineTemplates.all'), count: categories.reduce((sum, { count }) => sum + count, 0) }, ...categories]
})

// The public templates, then each organization's; nothing until the categories
// are in, so no template moves under the reader.
const owners = computed(() => {
  if (!ready.value) return []
  const shown = found.value.filter(group => type.value === ALL || group.id === type.value).flatMap(group => group.templates)
  const organizations = useOrganizationsStore().userOrganizations || []
  const ownerIds = [...new Set(shown.filter(tp => !tp.is_public).map(tp => tp.organization_id || ''))]
  return [
    { key: 'public', label: t('machineTemplates.publicGroup'), templates: shown.filter(tp => tp.is_public) },
    ...ownerIds.map(id => {
      const organization = organizations.find(o => o.id === id)
      return {
        key: id || 'none',
        label: organizationName(organization) || t('machineTemplates.orgGroup'),
        templates: shown.filter(tp => !tp.is_public && (tp.organization_id || '') === id)
      }
    })
  ].filter(owner => owner.templates.length)
})

// Its category, its distribution, where it runs, and how many labs use it.
function detailsOf(template: MachineTemplate): string {
  return [
    template.category && categoryLabel(template.category, locale.value),
    distributionLabel(distributions.value, template.compatible_instance_types?.[0]?.instance_type),
    templateRuntimes(template).map(runtime => t(`machineTemplates.runtime.${runtime}`)).join(', '),
    template.used_by_labs != null && t('machineTemplates.usedBy', { count: template.used_by_labs }, template.used_by_labs)
  ].filter(Boolean).join(' · ')
}

const distributions = ref<Distribution[]>([])
// The templates, categories and distributions have all answered.
const ready = ref(false)

// Nothing shows until all three answer, so groups never reorder and labels
// never change under the reader. Without the categories, they keep their
// names in alphabetical order; without the distributions, a card shows the
// template's image name.
function reloadLibrary() {
  return store.loadTemplates().catch(() => {
    loadError.value = t('machineTemplates.loadError')
  })
}

Promise.allSettled([
  reloadLibrary(),
  categoriesStore.loadCategories(),
  terminalService.getDistributions().then(list => { distributions.value = list })
]).then(() => { ready.value = true })
</script>

<style scoped>
.labinux-mt-page,
.labinux-mt-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.labinux-mt-page {
  padding: var(--spacing-lg) var(--spacing-sm) var(--spacing-2xl);
}

.labinux-mt-tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm) var(--spacing-md);
}

.labinux-mt-tools .form-control {
  flex: 1 1 260px;
  width: auto;
  max-width: none;
  min-height: 44px;
}

.labinux-mt-owner h2 {
  margin: 0 0 10px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.labinux-mt-icon {
  width: 32px;
  font-size: 24px;
  text-align: center;
  color: var(--color-link);
}

@media (max-width: 768px) {
  .labinux-mt-page {
    padding: var(--spacing-md) 0;
  }
}
</style>
