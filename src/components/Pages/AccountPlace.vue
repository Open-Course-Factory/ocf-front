<!-- One purchase of places (board 458, Licences "detail"): its period and how
     many places are taken in one line, then the places, each assigned or free.
     The board's "Attribuée le" and "Dernière session" columns are left out:
     ocf-core records neither when a place was assigned (assigned_at is the
     place's creation) nor a learner's last session per place. -->
<template>
  <PageFrame>
    <router-link to="/account/places" class="labinux-place-back">
      <ChevronLeft :size="16" aria-hidden="true" />{{ t('batchDetails.back') }}
    </router-link>

    <p v-if="isLoading && !batch" class="labinux-panel-intro">{{ t('batchDetails.loadingBatch') }}</p>

    <section v-else-if="!batch" class="labinux-panel" role="alert" data-testid="place-not-found">
      <h1 class="labinux-panel-title">{{ loadFailed ? t('batchDetails.loadError') : t('batchDetails.notFound') }}</h1>
      <p class="labinux-panel-intro">{{ t('batchDetails.notFoundHelp') }}</p>
    </section>

    <template v-else>
      <PageHeader :title="batchName" :intro="summary">
        <button v-if="batch.status === 'active'" type="button" class="labinux-btn" data-testid="place-add" @click="showAddLicensesModal = true">
          {{ t('batchDetails.addPlaces') }}
        </button>
        <button v-if="batch.status === 'active' && batch.available_quantity > 0" type="button" class="labinux-btn is-primary" data-testid="place-assign" @click="showAssignModal = true">
          {{ t('batchDetails.assignPlaces') }}
        </button>
      </PageHeader>

      <div class="labinux-place-filters">
        <input v-model="searchQuery" type="search" class="labinux-input labinux-place-search" :aria-label="t('batchDetails.search')" :placeholder="t('batchDetails.search')" data-testid="place-search" />
        <select v-model="selectedFilter" class="labinux-input labinux-place-filter" :aria-label="t('batchDetails.filter')">
          <option value="all">{{ t('batchDetails.allPlaces') }}</option>
          <option value="assigned">{{ t('batchDetails.assignedOnly') }}</option>
          <option value="unassigned">{{ t('batchDetails.freeOnly') }}</option>
        </select>
      </div>

      <section class="labinux-table-box" :aria-label="t('batchDetails.tableLabel')">
        <p v-if="isLoadingLicenses && licenses.length === 0" class="labinux-place-empty">{{ t('batchDetails.loadingLicenses') }}</p>
        <p v-else-if="filteredLicenses.length === 0" class="labinux-place-empty">{{ t('batchDetails.noLicenses') }}</p>
        <div v-else class="labinux-table-scroll">
          <table class="labinux-table labinux-place-table">
            <thead>
              <tr>
                <th scope="col" class="is-lead">{{ t('batchDetails.learner') }}</th>
                <th scope="col" class="is-actions"><span class="ocf-sr-only">{{ t('batchDetails.actions') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="license in filteredLicenses" :key="license.id" data-testid="place-row">
                <td>
                  <template v-if="isAssigned(license)">
                    <span class="labinux-place-name">{{ userName(license.user_id!) }}</span>
                    <span class="labinux-place-mail">{{ userEmail(license.user_id!) }}</span>
                  </template>
                  <span v-else class="labinux-place-name is-free">{{ t('batchDetails.freePlace') }}</span>
                </td>
                <td>
                  <div class="labinux-table-actions">
                    <button v-if="isAssigned(license)" type="button" class="labinux-btn is-small labinux-place-revoke" @click="confirmRevoke(license)">
                      {{ t('batchDetails.revoke') }}
                    </button>
                    <template v-else-if="license.status === 'unassigned'">
                      <button type="button" class="labinux-btn is-small" data-testid="place-row-assign" @click="showAssignModal = true">{{ t('batchDetails.assign') }}</button>
                      <DropdownMenu class="labinux-menu is-wide">
                        <template #trigger="{ open }">
                          <button type="button" class="labinux-icon-btn" aria-haspopup="menu" :aria-expanded="open" :aria-label="t('batchDetails.moreActions')">
                            <EllipsisVertical :size="20" aria-hidden="true" />
                          </button>
                        </template>
                        <button type="button" role="menuitem" class="labinux-menu-item is-danger" @click="removeFreePlace">{{ t('batchDetails.removePlace') }}</button>
                      </DropdownMenu>
                    </template>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <LicenseAssignmentModal :visible="showAssignModal" :batch-id="batchId" @close="showAssignModal = false" @assigned="handleLicenseAssigned" />
    <AddLicensesModal ref="addLicensesModalRef" :visible="showAddLicensesModal" :batch="batch" @close="showAddLicensesModal = false" @added="addPlaces" />
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ChevronLeft, EllipsisVertical } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import LicenseAssignmentModal from '../Modals/LicenseAssignmentModal.vue'
import AddLicensesModal from '../Modals/AddLicensesModal.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useNotification } from '../../composables/useNotification'
import { useSubscriptionBatchesStore } from '../../stores/subscriptionBatches'
import { useClassGroupsStore } from '../../stores/classGroups'
import { userService } from '../../services/domain/user'
import { extractErrorMessage } from '../../utils/formatters'
import type { UserSubscription } from '../../types/entities'

const { t } = useTranslations({
  en: {
    batchDetails: {
      back: 'Places for your learners',
      loadingBatch: 'Loading the purchase…',
      loadingLicenses: 'Loading the places…',
      notFound: 'This purchase cannot be found',
      loadError: 'This purchase could not be loaded',
      notFoundHelp: 'It may have been deleted, or belong to someone else. Go back to the list of your purchases.',
      name: '{name}, {n} places',
      summary: 'From {start} to {end}. {assigned} places assigned, {free} free.',
      addPlaces: 'Add places',
      assignPlaces: 'Assign places',
      search: 'Search a learner by name or email',
      filter: 'Places to show',
      allPlaces: 'All places',
      assignedOnly: 'Assigned',
      freeOnly: 'Free',
      tableLabel: 'The places',
      learner: 'Learner',
      actions: 'Actions',
      freePlace: 'Free place',
      noLicenses: 'No place matches.',
      revoke: 'Remove',
      assign: 'Assign',
      moreActions: 'More actions for this free place',
      removePlace: 'Delete this place',
      confirmRevoke: 'Remove this learner from the place? They lose access at once.',
      confirmRemovePlace: 'Delete this free place? Your total goes down by one, with a prorated credit.',
      assignSuccess: 'Place assigned',
      revokeSuccess: 'Learner removed from the place',
      removePlaceSuccess: 'Place deleted',
      addSuccess: 'Places added',
      assignError: 'The place could not be assigned.',
      revokeError: 'The learner could not be removed.',
      removePlaceError: 'The place could not be deleted.',
      addError: 'The places could not be added.'
    }
  },
  fr: {
    batchDetails: {
      back: 'Places pour vos apprenants',
      loadingBatch: "Chargement de l'achat…",
      loadingLicenses: 'Chargement des places…',
      notFound: 'Cet achat est introuvable',
      loadError: "Cet achat n'a pas pu être chargé",
      notFoundHelp: "Il a peut-être été supprimé, ou il appartient à quelqu'un d'autre. Revenez à la liste de vos achats.",
      name: '{name}, {n} places',
      summary: 'Du {start} au {end}. {assigned} places attribuées, {free} libres.',
      addPlaces: 'Ajouter des places',
      assignPlaces: 'Attribuer des places',
      search: 'Rechercher un apprenant par nom ou e-mail',
      filter: 'Places à afficher',
      allPlaces: 'Toutes les places',
      assignedOnly: 'Attribuées',
      freeOnly: 'Libres',
      tableLabel: 'Les places',
      learner: 'Apprenant',
      actions: 'Actions',
      freePlace: 'Place libre',
      noLicenses: 'Aucune place ne correspond.',
      revoke: 'Retirer',
      assign: 'Attribuer',
      moreActions: 'Autres actions pour cette place libre',
      removePlace: 'Supprimer cette place',
      confirmRevoke: "Retirer cet apprenant de sa place ? Il perd l'accès tout de suite.",
      confirmRemovePlace: "Supprimer cette place libre ? Vous aurez une place de moins, et Labinux vous remboursera les jours restants par un avoir.",
      assignSuccess: 'Place attribuée',
      revokeSuccess: 'Apprenant retiré de sa place',
      removePlaceSuccess: 'Place supprimée',
      addSuccess: 'Places ajoutées',
      assignError: "La place n'a pas pu être attribuée.",
      revokeError: "L'apprenant n'a pas pu être retiré.",
      removePlaceError: "La place n'a pas pu être supprimée.",
      addError: "Les places n'ont pas pu être ajoutées."
    }
  }
})

const route = useRoute()
const batchStore = useSubscriptionBatchesStore()
const groupsStore = useClassGroupsStore()
const { showSuccess, showError, showConfirm } = useNotification()
const { formatDate } = useFormatters()

const batchId = route.params.id as string

const isLoading = ref(true)
const loadFailed = ref(false)
const isLoadingLicenses = ref(false)
const showAssignModal = ref(false)
const showAddLicensesModal = ref(false)
const addLicensesModalRef = ref<InstanceType<typeof AddLicensesModal> | null>(null)
const selectedFilter = ref<'all' | 'assigned' | 'unassigned'>('all')
const searchQuery = ref('')
const users = ref(new Map<string, any>())

// The list holds the purchase; the single-batch endpoint is the fallback.
const batch = computed(() => batchStore.batches.find(b => b.id === batchId) ?? (batchStore.currentBatch?.id === batchId ? batchStore.currentBatch : null))
const licenses = computed(() => batchStore.currentBatchLicenses)

const groupName = computed(() => {
  const group: any = batch.value?.group_id && groupsStore.entities.find((g: any) => g.id === batch.value!.group_id)
  return group ? (group.display_name || group.name) : ''
})
const batchName = computed(() => t('batchDetails.name', { name: groupName.value || batch.value?.subscription_plan?.name || '', n: batch.value?.total_quantity ?? 0 }))
const summary = computed(() => t('batchDetails.summary', {
  start: formatDate(batch.value?.current_period_start),
  end: formatDate(batch.value?.current_period_end),
  assigned: batch.value?.assigned_quantity ?? 0,
  free: batch.value?.available_quantity ?? 0
}))

const isAssigned = (license: UserSubscription) => license.status === 'active' && !!license.user_id
const userName = (userId: string) => {
  const user = users.value.get(userId)
  return user?.display_name || user?.username || user?.name || userId.substring(0, 8)
}
const userEmail = (userId: string) => users.value.get(userId)?.email ?? ''

const filteredLicenses = computed(() => {
  const query = searchQuery.value.trim().toLowerCase()
  return licenses.value.filter(license => {
    if (selectedFilter.value === 'assigned' && !isAssigned(license)) return false
    if (selectedFilter.value === 'unassigned' && license.status !== 'unassigned') return false
    if (!query) return true
    return isAssigned(license) && `${userName(license.user_id!)} ${userEmail(license.user_id!)}`.toLowerCase().includes(query)
  })
})

async function loadUsers() {
  const ids = licenses.value.filter(isAssigned).map(l => l.user_id!).filter(id => !users.value.has(id))
  if (ids.length === 0) return
  try {
    for (const user of await userService.getUsersByIds(ids)) users.value.set(user.id, user)
  } catch (err) {
    console.error('Error loading users:', err)
  }
}

async function loadLicenses() {
  isLoadingLicenses.value = true
  try {
    await batchStore.loadBatchLicenses(batchId)
    await loadUsers()
  } finally {
    isLoadingLicenses.value = false
  }
}

async function reload() {
  await batchStore.loadBatches()
  await loadLicenses()
}

async function act(action: () => Promise<unknown>, success: string, failure: string) {
  try {
    await action()
    showSuccess(t(success))
    await reload()
    return true
  } catch (err) {
    showError(extractErrorMessage(err, t(failure)))
    return false
  }
}

async function handleLicenseAssigned(userId: string) {
  if (await act(() => batchStore.assignLicense(batchId, userId), 'batchDetails.assignSuccess', 'batchDetails.assignError')) {
    showAssignModal.value = false
  }
}

async function confirmRevoke(license: UserSubscription) {
  if (!(await showConfirm(t('batchDetails.confirmRevoke')))) return
  await act(() => batchStore.revokeLicense(batchId, license.id), 'batchDetails.revokeSuccess', 'batchDetails.revokeError')
}

// A free place goes by lowering the purchase's quantity: Stripe prorates it.
async function removeFreePlace() {
  if (!batch.value || !(await showConfirm(t('batchDetails.confirmRemovePlace')))) return
  await act(() => batchStore.updateBatchQuantity(batchId, batch.value!.total_quantity - 1), 'batchDetails.removePlaceSuccess', 'batchDetails.removePlaceError')
}

async function addPlaces(newQuantity: number) {
  const added = await act(() => batchStore.updateBatchQuantity(batchId, newQuantity), 'batchDetails.addSuccess', 'batchDetails.addError')
  if (added) showAddLicensesModal.value = false
  else addLicensesModalRef.value?.resetSubmitting()
}

onMounted(async () => {
  groupsStore.loadEntities().catch(() => {})
  try {
    if (batchStore.batches.length === 0) await batchStore.loadBatches()
    if (!batch.value) await batchStore.loadBatch(batchId)
    if (batch.value) await loadLicenses()
  } catch (err: any) {
    // ocf-core answers 404 for a purchase that does not exist and 403 for someone else's.
    loadFailed.value = ![403, 404].includes(err?.response?.status)
  } finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.labinux-place-back {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  color: var(--color-link);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.labinux-place-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 12px;
}

.labinux-place-search {
  flex: 1 1 280px;
  min-width: 0;
  width: auto;
}

.labinux-place-filter {
  flex: 0 1 220px;
  width: auto;
}

.labinux-place-table {
  min-width: 480px;
}

.labinux-place-name {
  display: block;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-place-name.is-free {
  color: var(--color-text-muted);
}

.labinux-place-mail {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-place-revoke {
  color: var(--color-danger-text);
}

.labinux-place-empty {
  margin: 0;
  padding: 20px 16px;
  color: var(--color-text-muted);
}
</style>
