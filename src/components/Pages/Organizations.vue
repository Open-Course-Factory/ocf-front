<!-- Vos organisations (board 457, Main): the team organisations the person
     belongs to. The personal space is no organisation (decision 2): it has no
     card, and its plan and settings are in Mon compte. -->
<template>
  <PageFrame>
    <PageHeader :title="t('organizationsPage.title')" :promise="t('organizationsPage.promise')" :accent="t('organizationsPage.promiseAccent')" :intro="t('organizationsPage.intro')">
      <button v-if="planAllowsClassrooms !== false" type="button" class="labinux-btn is-primary" data-testid="org-create" @click="openCreate">
        {{ t('organizationsPage.create') }}
      </button>
    </PageHeader>

    <div v-if="organizations.length" class="labinux-orgs-grid">
      <OrganizationCard v-for="org in organizations" :key="org.id" :organization="org" :role="membershipsStore.getOrgRole(org.id)" />
    </div>

    <section v-else-if="isLoaded" class="labinux-panel" aria-labelledby="orgs-empty-title" data-testid="orgs-empty">
      <h2 id="orgs-empty-title" class="labinux-orgs-empty-title">{{ t('organizationsPage.empty.title') }}</h2>
      <p class="labinux-orgs-empty-lead">{{ t('organizationsPage.empty.lead') }}</p>
      <ul class="labinux-checklist labinux-orgs-empty-uses">
        <li v-for="use in USES" :key="use"><Check :size="18" :stroke-width="2.25" aria-hidden="true" />{{ t(`organizationsPage.empty.${use}`) }}</li>
      </ul>
      <p v-if="planAllowsClassrooms === false" class="labinux-panel-intro" data-testid="orgs-plan-required">
        {{ t('organizationsPage.empty.planRequired') }}
        <router-link :to="plansFor('classes')">{{ t('organizationsPage.empty.seePlans') }}</router-link>
      </p>
    </section>

    <p class="labinux-orgs-note" data-testid="orgs-personal-note">
      {{ t('organizationsPage.personal') }}
      <router-link to="/account/subscription">{{ t('organizationsPage.account') }}</router-link>.
    </p>

    <CreateOrganizationDialog
      :visible="isCreateOpen"
      :is-submitting="isSubmitting"
      :error="createError"
      @close="isCreateOpen = false"
      @submit="create"
    />
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Check } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import OrganizationCard from '../Organizations/OrganizationCard.vue'
import CreateOrganizationDialog from '../Organizations/CreateOrganizationDialog.vue'
import { useOrganizationsStore } from '../../stores/organizations'
import { useCurrentUserStore } from '../../stores/currentUser'
import { useUserMembershipsStore } from '../../stores/userMemberships'
import { useClassroomEntitlement } from '../../composables/useClassroomEntitlement'
import { plansFor } from '../../router/accountRoutes'
import { useTranslations } from '../../composables/useTranslations'
import type { CreateOrganizationRequest } from '../../types'

const USES = ['invite', 'share', 'proofs'] as const

const { t } = useTranslations({
  en: {
    organizationsPage: {
      title: 'Your organisations',
      promise: 'Work',
      promiseAccent: 'with your teams.',
      intro: 'The teams you belong to, with their members, their classes and their labs.',
      create: 'Create an organisation',
      empty: {
        title: 'You belong to no organisation',
        lead: 'An organisation brings a team together around the same classes. It lets you:',
        invite: 'invite instructors and managers;',
        share: 'share classes and labs;',
        proofs: 'keep the training records in one place.',
        planRequired: 'Creating an organisation takes the Formateur plan. With your current plan, you can join an organisation that invites you.',
        seePlans: 'See the plans'
      },
      personal: 'Your personal space is not an organisation: your plan, your invoices and your settings are in',
      account: 'My account',
      classroomPlanRequired: 'Your plan does not cover teaching, so Labinux refused this organisation. The Formateur plan adds organisations, classes and places for learners: you will find it under Plans.',
      submitFailed: 'Labinux could not create the organisation. Try again.'
    }
  },
  fr: {
    organizationsPage: {
      title: 'Vos organisations',
      promise: 'Travaillez',
      promiseAccent: 'avec vos équipes.',
      intro: 'Les équipes dont vous faites partie, avec leurs membres, leurs classes et leurs labs.',
      create: 'Créer une organisation',
      empty: {
        title: "Vous ne faites partie d'aucune organisation",
        lead: 'Une organisation réunit une équipe autour des mêmes classes. Elle sert à :',
        invite: 'inviter des intervenants et des responsables ;',
        share: 'partager des classes et des labs ;',
        proofs: 'garder les preuves de formation au même endroit.',
        planRequired: 'Pour créer une organisation, il faut l\'offre Formateur. Avec votre offre actuelle, vous pouvez rejoindre une organisation qui vous invite.',
        seePlans: 'Voir les offres'
      },
      personal: "Votre espace personnel n'est pas une organisation : votre plan, vos factures et vos réglages sont dans",
      account: 'Mon compte',
      classroomPlanRequired: "Votre plan ne couvre pas l'enseignement : Labinux a refusé cette organisation. Le plan Formateur ajoute les organisations, les classes et les places pour les apprenants : vous le trouverez dans Plans.",
      submitFailed: "Labinux n'a pas pu créer l'organisation. Réessayez."
    }
  }
})

const route = useRoute()
const router = useRouter()
const organizationsStore = useOrganizationsStore()
const currentUserStore = useCurrentUserStore()
const membershipsStore = useUserMembershipsStore()
// The same org-less verdict the create endpoint applies (core #476).
const { planAllowsClassrooms } = useClassroomEntitlement()

const organizations = computed(() => organizationsStore.businessOrganizations)
const isLoaded = ref(false)
const isCreateOpen = ref(false)
const isSubmitting = ref(false)
const createError = ref('')

function openCreate() {
  createError.value = ''
  isCreateOpen.value = true
}

onMounted(async () => {
  // Each failure is contained: the creation decision below waits for these, and
  // a request that fails for its own reasons must not also cost the person the
  // form they asked for.
  await Promise.all([
    organizationsStore.loadOrganizations().catch(() => null),
    membershipsStore.loadMemberships().catch(() => null),
    currentUserStore.ensurePermissionsLoaded().catch(() => null)
  ])
  isLoaded.value = true

  // `?create=1` opens the form on arrival, so a call to action elsewhere lands
  // on what it promised. Not when the plan cannot carry an organisation: the
  // endpoint refuses it (core #476). An unresolved verdict still opens it.
  if (route.query.create && planAllowsClassrooms.value !== false) openCreate()
})

async function create(data: CreateOrganizationRequest) {
  isSubmitting.value = true
  createError.value = ''
  try {
    const created = await organizationsStore.createOrganization(data)
    isCreateOpen.value = false
    if (created?.id) router.push(`/organizations/${created.id}`)
  } catch (err: any) {
    createError.value = await describeCreateFailure(err)
  } finally {
    isSubmitting.value = false
  }
}

/**
 * Why the creation failed, in the person's language. A refusal for want of a
 * teaching plan (core #476) carries classroom_denied_reason in the entity-error
 * envelope; the permissions are read again on the way, so the page stops
 * offering what the backend just refused.
 */
async function describeCreateFailure(err: any): Promise<string> {
  const failure = err.response?.data?.error
  if (failure?.details?.classroom_denied_reason) {
    await currentUserStore.loadPermissions().catch(() => null)
    return t('organizationsPage.classroomPlanRequired')
  }
  // Two envelopes reach this page: `error.message` from the entity routes,
  // `error_message` from the hand-written organisation controllers.
  return failure?.message || err.response?.data?.error_message || err.message || t('organizationsPage.submitFailed')
}
</script>

<style scoped>
.labinux-orgs-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(340px, 100%), 1fr));
  gap: 16px;
}

.labinux-orgs-empty-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.25rem;
  font-weight: var(--font-weight-bold);
}

.labinux-orgs-empty-lead {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
}

.labinux-orgs-empty-uses {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.labinux-orgs-note {
  margin: 0;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}

@media (max-width: 640px) {
  .labinux-orgs-empty-uses {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
