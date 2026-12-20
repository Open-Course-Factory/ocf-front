<!-- Mes classes (board 455, Main and Empty; decisions 1-8): the classes and the
     groups the caller runs, in every organisation, one section each, to follow
     them live. Managing them (groups, archives) is each organisation's Classes
     page. The page polls every 30 s, so it has no refresh button. -->
<template>
  <PageFrame class="labinux-my-classes">
    <PageHeader :title="t('myClasses.title')" :promise="t('myClasses.promise')" :accent="t('myClasses.promiseAccent')" :intro="t('myClasses.intro')">
      <button v-if="creatableOrganizations.length" type="button" class="labinux-btn is-primary" data-testid="create-class" @click="isCreateOpen = true">
        {{ t('myClasses.newClass') }}
      </button>
    </PageHeader>

    <div v-if="store.error" class="labinux-notice is-danger" role="alert">
      <p>{{ t('myClasses.loadError') }}</p>
      <button type="button" class="labinux-btn" data-testid="retry" @click="store.loadGroups()">{{ t('myClasses.retry') }}</button>
    </div>

    <template v-if="store.groups.length">
      <div class="labinux-list-tools">
        <input v-model="searchQuery" type="search" class="labinux-input" :aria-label="t('myClasses.search')" :placeholder="t('myClasses.search')" data-testid="class-search" />
        <label class="labinux-check">
          <input v-model="showArchived" type="checkbox" data-testid="show-archived" />
          {{ t('myClasses.showArchived') }}
        </label>
      </div>

      <section v-for="section in sections" :key="section.organizationId" class="labinux-panel" :aria-label="section.name" data-testid="console-section">
        <div class="labinux-panel-head">
          <h2 class="labinux-panel-title">{{ section.name }}</h2>
          <router-link :to="organizationPagePath(section.organizationId, 'classes')">{{ t('myClasses.allClasses') }}</router-link>
        </div>
        <div class="labinux-table-scroll">
          <table class="labinux-panel-table">
            <thead>
              <tr>
                <th scope="col">{{ t('myClasses.class') }}</th>
                <th scope="col">{{ t('myClasses.dates') }}</th>
                <th scope="col">{{ t('myClasses.connected') }}</th>
                <th scope="col">{{ t('myClasses.labs') }}</th>
                <th scope="col">{{ t('myClasses.state') }}</th>
                <th scope="col"><span class="ocf-sr-only">{{ t('myClasses.actions') }}</span></th>
              </tr>
            </thead>
            <tbody>
              <ClassConsoleRow v-for="row in section.rows" :key="row.summary.group_id" :row="row" />
            </tbody>
          </table>
        </div>
      </section>
      <p v-if="!sections.length" class="labinux-panel-intro">{{ t('myClasses.noMatch', { query: searchQuery }) }}</p>
    </template>

    <EmptyState
      v-else-if="emptyState"
      :icon="GraduationCap"
      :title="t(`myClasses.${emptyState}.title`)"
      :description="t(`myClasses.${emptyState}.body`)"
      :action-text="t(`myClasses.${emptyState}.cta`)"
      @action="followEmptyState"
    />

    <EntityModal
      :visible="isCreateOpen"
      :entity-store="classGroupsStore"
      entity-name="class-groups"
      :fixed-values="createFixedValues"
      :title="t('myClasses.newClass')"
      :save-text="t('myClasses.create')"
      @submit="createClass"
      @close="isCreateOpen = false"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { GraduationCap } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import EmptyState from '../Common/EmptyState.vue'
import { plansFor } from '../../router/accountRoutes'
import EntityModal from '../Modals/EntityModal.vue'
import ClassConsoleRow from '../Groups/ClassConsoleRow.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useClassroomEntitlement } from '../../composables/useClassroomEntitlement'
import { useEntitySearch } from '../../composables/useEntitySearch'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import { useToast } from '../../composables/useToast'
import { useTeacherGroupsStore } from '../../stores/teacherGroups'
import { useOrganizationsStore } from '../../stores/organizations'
import { useClassGroupsStore, canHoldClassesOf } from '../../stores/classGroups'
import { organizationPagePath } from '../../router/organizationPages'
import { organizationName } from '../../utils/organizationName'
import { classConsoleSections } from '../../utils/classConsoleSections'
import { extractErrorMessage } from '../../utils/formatters'

const REFRESH_INTERVAL_MS = 30000

const { t } = useTranslations({
  en: {
    myClasses: {
      title: 'My classes',
      promise: 'Follow your classes',
      promiseAccent: 'live.',
      intro: 'The classes and the groups you run, in all your organisations. The page updates itself.',
      newClass: 'New class',
      create: 'Create the class',
      loadError: 'Labinux could not load your classes. Check your connection, then try again.',
      retry: 'Try again',
      search: 'Search a class',
      showArchived: 'Show the archived classes',
      allClasses: "See all the organisation's classes",
      class: 'Class',
      dates: 'Dates',
      connected: 'Connected',
      labs: 'Labs in progress',
      state: 'State',
      actions: 'Actions',
      noMatch: 'No class matches "{query}".',
      createError: 'Labinux could not create the class.',
      noClass: { title: 'You have no class yet', body: 'A class brings learners together. You give them labs, then you follow their work live.', cta: 'New class' },
      noOrg: { title: 'To open a class, create an organisation first', body: 'A class always belongs to an organisation: it holds the members, the labs and the plan.', cta: 'Create an organisation' },
      planBlocked: { title: 'Your plan does not open a class yet', body: 'With the Formateur plan, you create your organisation and open your classes in it. Your current plan covers only your own machines.', cta: 'See the Formateur plan' }
    }
  },
  fr: {
    myClasses: {
      title: 'Mes classes',
      promise: 'Suivez vos classes',
      promiseAccent: 'en direct.',
      intro: 'Les classes et les groupes que vous animez, dans toutes vos organisations. La page se met à jour toute seule.',
      newClass: 'Nouvelle classe',
      create: 'Créer la classe',
      loadError: "Labinux n'a pas pu charger vos classes. Vérifiez votre connexion, puis réessayez.",
      retry: 'Réessayer',
      search: 'Chercher une classe',
      showArchived: 'Afficher les classes archivées',
      allClasses: "Voir toutes les classes de l'organisation",
      class: 'Classe',
      dates: 'Dates',
      connected: 'Connectés',
      labs: 'Labs en cours',
      state: 'État',
      actions: 'Actions',
      noMatch: 'Aucune classe ne correspond à "{query}".',
      createError: "Labinux n'a pas pu créer la classe.",
      noClass: { title: "Vous n'avez pas encore de classe", body: 'Une classe réunit des apprenants. Vous leur donnez des labs, puis vous suivez leur travail en direct.', cta: 'Nouvelle classe' },
      noOrg: { title: "Pour ouvrir une classe, créez d'abord une organisation", body: "Une classe appartient toujours à une organisation : c'est elle qui a les membres, les labs et le plan.", cta: 'Créer une organisation' },
      planBlocked: { title: 'Vous ne pouvez pas encore ouvrir de classe avec votre offre', body: 'Avec l\'offre Formateur, vous créez votre organisation et vous y ouvrez vos classes. Votre offre actuelle couvre seulement vos propres machines.', cta: 'Voir l\'offre Formateur' }
    }
  }
})

const router = useRouter()
const { locale } = useI18n()
const toast = useToast()
const store = useTeacherGroupsStore()
const organizationsStore = useOrganizationsStore()
const classGroupsStore = useClassGroupsStore()
const { planAllowsClassrooms } = useClassroomEntitlement()

const showArchived = ref(false)
const isCreateOpen = ref(false)

const { searchQuery, results: matchingClasses } = useEntitySearch(computed(() => store.groups), ref(undefined))

const sections = computed(() => classConsoleSections(
  matchingClasses.value,
  organizationsStore.organizations.map(org => ({ id: org.id, name: organizationName(org) })),
  showArchived.value || !!searchQuery.value,
  locale.value,
))

const creatableOrganizations = computed(() => organizationsStore.businessOrganizations.filter(canHoldClassesOf))

// The organisation is asked only when there is a choice (decision 7); a class
// is never created as a group here, groups come from the Classes page.
const createFixedValues = computed(() => creatableOrganizations.value.length === 1
  ? { parent_group_id: '', organization_id: creatableOrganizations.value[0].id }
  : { parent_group_id: '' })

const emptyState = computed(() => {
  if (!store.isLoaded || store.groups.length) return null
  if (creatableOrganizations.value.length) return 'noClass'
  return planAllowsClassrooms.value === false ? 'planBlocked' : 'noOrg'
})

function followEmptyState() {
  if (emptyState.value === 'noClass') isCreateOpen.value = true
  else if (emptyState.value === 'noOrg') router.push('/organizations?create=1')
  else router.push(plansFor('classes'))
}

// The form stays open on a refusal, with what was typed.
async function createClass(data: Record<string, string>) {
  try {
    await classGroupsStore.createEntity('/class-groups', data)
    isCreateOpen.value = false
    await store.loadGroups()
  } catch (err) {
    toast.error(extractErrorMessage(err, t('myClasses.createError')))
  }
}

// Reuses the fetch the landing decision just made when arriving from login.
onMounted(() => { store.ensureLoaded(REFRESH_INTERVAL_MS) })

// A tick landing during a request would only queue a second one behind it.
useVisiblePolling(() => {
  if (!store.isLoading) store.loadGroups()
}, REFRESH_INTERVAL_MS)
</script>
