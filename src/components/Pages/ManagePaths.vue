<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * A trainer's learning paths: those of the organization they work in, which
 * they create, edit, duplicate and delete. Learners follow them on the
 * "Parcours" page (MyPaths.vue); administrators write the public ones.
 */
-->

<template>
  <PageFrame class="labinux-manage-paths">
    <PageHeader :title="t('managePaths.title')" :intro="t('managePaths.intro')">
      <Button variant="primary" data-testid="managed-path-new" @click="openNew()">{{ t('managePaths.new') }}</Button>
    </PageHeader>

    <div v-if="isLoading" class="labinux-row-skeleton" aria-busy="true"><span v-for="n in 4" :key="n"></span></div>
    <EmptyState v-else-if="error" :icon="TriangleAlert" :title="error" description="" :action-text="t('managePaths.retry')" @action="load" />
    <EmptyState v-else-if="!paths.length" :icon="Route" :title="t('managePaths.emptyTitle')" :description="t('managePaths.empty')" :action-text="t('managePaths.new')" @action="openNew()" />
    <RowList v-else>
      <ListRow
        v-for="path in paths"
        :key="path.id"
        :title="path.title"
        :description="path.description"
        :details="detailsOf(path)"
        :menu-testid="`managed-path-menu-${path.id}`"
        data-testid="managed-path"
      >
        <template #action>
          <Button v-if="path.permissions?.update" variant="outline-primary" data-testid="managed-path-edit" @click="openEdit(path)">{{ t('managePaths.edit') }}</Button>
          <!-- A colleague's path: copying it is what this trainer can do with it. -->
          <Button v-else variant="outline-primary" data-testid="managed-path-copy" @click="duplicate(path)">{{ t('managePaths.duplicate') }}</Button>
        </template>
        <template #menu>
          <button type="button" class="ocf-dropdown-item" :disabled="busy" data-testid="managed-path-duplicate" @click="duplicate(path)">{{ t('managePaths.duplicate') }}</button>
          <button v-if="path.permissions?.delete" type="button" class="ocf-dropdown-item ocf-dropdown-item--danger" :disabled="busy" data-testid="managed-path-delete" @click="remove(path)">{{ t('managePaths.delete') }}</button>
        </template>
      </ListRow>
    </RowList>

    <PathFormModal
      :visible="showForm"
      :path="editing"
      :labs="labs"
      :fixed-values="fixedValues"
      :draft="draft"
      @submit="create"
      @modify="save"
      @close="showForm = false"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { Route, TriangleAlert } from 'lucide-vue-next'
import { computed, onMounted, ref, watch } from 'vue'
import EmptyState from '../Common/EmptyState.vue'
import ListRow from '../Common/ListRow.vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import RowList from '../Common/RowList.vue'
import PathFormModal from '../LearningPaths/PathFormModal.vue'
import Button from '../UI/Button.vue'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { teacherService } from '../../services/domain/scenario/teacherService'
import { userService } from '../../services/domain/user/userService'
import { refusalOf } from '../../utils/refusalReason'
import { nameOfUser } from '../../utils/userName'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useLearningPathsStore, type LearningPath } from '../../stores/learningPaths'
import { useOrganizationsStore } from '../../stores/organizations'

const { t } = useTranslations({
  en: {
    managePaths: {
      title: 'Manage learning paths',
      intro: 'Put labs in the order your learners play them, then give the path to a class.',
      new: 'New learning path',
      edit: 'Edit',
      duplicate: 'Duplicate',
      delete: 'Delete',
      retry: 'Retry',
      emptyTitle: 'Create your first learning path',
      empty: 'A learning path puts your organization\'s labs in the order your learners play them.',
      by: 'by {name}',
      classes: 'in 1 class: {names} | in {n} classes: {names}',
      inUse: 'This learning path is still in the class {names}. Take it off the class first. | This learning path is still in {n} classes: {names}. Take it off them first.',
      inUseArchived: 'This learning path is still in {n} classes, 1 of them archived: {names}. Take it off them first. | This learning path is still in {n} classes, {archived} of them archived: {names}. Take it off them first.',
      loadError: 'The learning paths could not be loaded.',
      saveError: 'The learning path could not be saved.',
      labRefused: 'You can no longer put the lab "{title}" on this learning path. Remove it, then save.',
      aLabRefused: 'You can no longer put one of the labs in the list on this learning path. Remove it, then save.',
      deleteConfirm: 'Delete the learning path "{title}"?',
      deleteError: 'The learning path could not be deleted.',
      copyOf: '{title} (copy)',
      shared: 'shared with the trainers',
      locked: 'set order'
    }
  },
  fr: {
    managePaths: {
      title: 'Gérer les parcours',
      intro: 'Rangez les labs dans l\'ordre où vos apprenants les font, puis donnez le parcours à une classe.',
      new: 'Nouveau parcours',
      edit: 'Modifier',
      duplicate: 'Dupliquer',
      delete: 'Supprimer',
      retry: 'Réessayer',
      emptyTitle: 'Créez votre premier parcours',
      empty: 'Un parcours range les labs de votre organisation dans l\'ordre où vos apprenants les font.',
      by: 'par {name}',
      classes: 'dans 1 classe\u00a0: {names} | dans {n} classes\u00a0: {names}',
      inUse: 'Ce parcours est encore dans la classe {names}. Retirez-le d\'abord de cette classe. | Ce parcours est encore dans {n} classes\u00a0: {names}. Retirez-le d\'abord de ces classes.',
      inUseArchived: 'Ce parcours est encore dans {n} classes, dont 1 archivée\u00a0: {names}. Retirez-le d\'abord de ces classes. | Ce parcours est encore dans {n} classes, dont {archived} archivées\u00a0: {names}. Retirez-le d\'abord de ces classes.',
      loadError: 'Impossible de charger les parcours.',
      saveError: 'Impossible d\'enregistrer le parcours.',
      labRefused: 'Vous ne pouvez plus mettre le lab "{title}" dans ce parcours. Retirez-le, puis enregistrez.',
      aLabRefused: 'Vous ne pouvez plus mettre l\'un des labs de la liste dans ce parcours. Retirez-le, puis enregistrez.',
      deleteConfirm: 'Supprimer le parcours "{title}"\u00a0?',
      deleteError: 'Impossible de supprimer le parcours.',
      copyOf: '{title} (copie)',
      shared: 'partagé avec les formateurs',
      locked: 'ordre imposé'
    }
  }
})

const { showConfirm, showError } = useNotification()
const pathsStore = useLearningPathsStore()
const organizationsStore = useOrganizationsStore()
const currentUserStore = useCurrentUserStore()

const organizationId = computed(() => organizationsStore.currentOrganization?.id ?? '')
const paths = computed(() => pathsStore.orderedPaths.filter(path => path.organization_id === organizationId.value))


const detailsOf = (path: LearningPath) => [
  pathsStore.labCount(path.scenario_ids),
  authorOf(path),
  classesOf(path),
  path.locked_order ? t('managePaths.locked') : '',
  path.shared_in_org ? t('managePaths.shared') : ''
].filter(Boolean).join(' · ')

// The colleagues whose paths the trainer reads, named in one request.
const authorNames = ref(new Map<string, string>())
async function loadAuthorNames() {
  const ids = [...new Set(paths.value.map(path => path.created_by_id ?? '').filter(id => id && id !== currentUserStore.userId))]
  if (!ids.length) return
  try {
    const users = await userService.getUsersByIds(ids)
    authorNames.value = new Map(users.map(user => [user.id, nameOfUser(user)]))
  } catch {
    // Without the names, the rows still read: only "by …" is left out.
  }
}

const classesOf = (path: LearningPath) => {
  const n = path.classes?.length ?? 0
  return n ? t('managePaths.classes', { n, names: path.classes!.map(group => group.name).join(', ') }, n) : ''
}

const authorOf = (path: LearningPath) => {
  const name = authorNames.value.get(path.created_by_id ?? '')
  return name ? t('managePaths.by', { name }) : ''
}

const labs = ref<{ id: string, title: string }[]>([])
const isLoading = ref(true)
const error = ref('')
async function load() {
  error.value = ''
  // A personal space holds no class, so no path to write (the menu does not offer the page there).
  if (!organizationId.value) {
    isLoading.value = false
    return
  }
  isLoading.value = true
  try {
    const [, found] = await Promise.all([
      pathsStore.loadPaths(),
      teacherService.listPathLabs(organizationId.value)
    ])
    labs.value = found
    await loadAuthorNames()
  } catch (err: any) {
    error.value = err.response?.data?.error_message || t('managePaths.loadError')
  } finally {
    isLoading.value = false
  }
}
onMounted(load)
// Another organization is other paths, and other labs to put on them.
watch(organizationId, load)

// --- The form -------------------------------------------------------------------

const showForm = ref(false)
const editing = ref<LearningPath | null>(null)
const draft = ref<Record<string, unknown>>()
// A trainer writes their organization's paths, never public ones.
const fixedValues = computed(() => editing.value ? { is_public: false } : { is_public: false, organization_id: organizationId.value })

function openNew(copied?: Record<string, unknown>) {
  editing.value = null
  draft.value = copied
  showForm.value = true
}

function openEdit(path: LearningPath) {
  editing.value = path
  showForm.value = true
}

// ocf-core refuses a lab the trainer may no longer put on the path (one
// archived or taken back since) as a validation error on scenario_ids, naming
// the lab: the trainer cannot see it in their picker any more.
function refusedLab(err: any): string {
  const refusal = err.response?.data?.error
  if (refusal?.code !== 'ENT004' || refusal.details?.field !== 'scenario_ids') return ''
  const title = refusal.details.scenario_title
  return title ? t('managePaths.labRefused', { title }) : t('managePaths.aLabRefused')
}

async function whileSaving(action: () => Promise<unknown>, failure: string) {
  try {
    await action()
    showForm.value = false
  } catch (err: any) {
    showError(whyNotSaved(err, failure))
  }
}

const whyNotSaved = (err: any, failure: string) =>
  refusedLab(err) || err.response?.data?.error_message || t(failure)

const create = (data: Record<string, any>) => whileSaving(() => pathsStore.createEntity('/learning-paths', data), 'managePaths.saveError')
// ocf-core answers an edit without the path: the list is read again, as Entity.vue does.
const save = (data: Record<string, any>) => whileSaving(async () => {
  await pathsStore.updateEntity('/learning-paths', editing.value!.id, data)
  await pathsStore.loadPaths()
}, 'managePaths.saveError')

// --- Duplicate and delete -----------------------------------------------------

// A copy is the caller's own, unshared, and nothing until they add it: the new
// path form opens on it, to change what made them copy it (the order, the lock).
function duplicate(path: LearningPath) {
  openNew({
    title: t('managePaths.copyOf', { title: path.title }),
    description: path.description,
    scenario_ids: [...(path.scenario_ids ?? [])],
    locked_order: path.locked_order,
    shared_in_org: false
  })
}

const busy = ref(false)

// ocf-core keeps a path while it is in a class: it names the classes, and
// counts the archived ones, which the trainer no longer sees.
function whyNotDeleted(err: any): string {
  const { reason, details } = refusalOf(err)
  if (reason !== 'path_in_use') return err.response?.data?.error_message || t('managePaths.deleteError')
  const names: string[] = details.classes ?? []
  const archived: number = details.archived_count ?? 0
  // ocf-core names every class, the archived ones included.
  const n = names.length
  const words = { n, archived, names: names.join(', ') }
  return archived ? t('managePaths.inUseArchived', words, archived) : t('managePaths.inUse', words, n)
}

async function remove(path: LearningPath) {
  if (!await showConfirm(t('managePaths.deleteConfirm', { title: path.title }))) return
  busy.value = true
  try {
    await pathsStore.deleteEntity('/learning-paths', path.id)
  } catch (err: any) {
    showError(whyNotDeleted(err))
  } finally {
    busy.value = false
  }
}
</script>
