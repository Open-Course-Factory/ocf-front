<!-- Plan et usage (board 457, Plan; decision 3): the plan the organisation uses,
     its owner's or one it pays directly, and the machines running now. No plan
     change from here: ocf-core always refused it. -->
<template>
  <PageFrame>
    <template v-if="isOpen && isLoaded">
      <PageHeader :title="t('organizationPlan.title')" :intro="t('organizationPlan.intro')" />

      <p v-if="usageFailed" class="labinux-notice is-danger" role="alert" data-testid="org-plan-error">{{ t('organizationPlan.loadError') }}</p>

      <div v-else-if="source === 'none'" class="labinux-notice is-danger" role="status" data-testid="org-plan-stopped">
        <CircleAlert :size="20" aria-hidden="true" />
        <p>{{ t('organizationPlan.stopped', { owner: ownerName }) }}</p>
        <router-link v-if="isPlanOwner" to="/account/plans" class="labinux-btn">{{ t('organizationPlan.resume') }}</router-link>
      </div>

      <section v-if="!usageFailed" class="labinux-panel" aria-labelledby="org-plan-title" data-testid="org-plan">
        <div class="labinux-panel-head">
          <div>
            <div class="labinux-plan-heading">
              <h2 id="org-plan-title" class="labinux-plan-name">{{ t('organizationPlan.plan', { name: planName }) }}</h2>
              <span class="labinux-pill" :class="{ 'is-danger': source === 'none' }" data-testid="org-plan-pill">{{ pill }}</span>
            </div>
            <p class="labinux-plan-price">{{ sourceLine }}</p>
          </div>
          <router-link v-if="source === 'owner' && isPlanOwner" to="/account/subscription" class="labinux-btn">{{ t('organizationPlan.manage') }}</router-link>
        </div>
        <ul v-if="bullets.length" class="labinux-checklist">
          <li v-for="bullet in bullets" :key="bullet"><Check :size="18" :stroke-width="2.25" aria-hidden="true" />{{ bullet }}</li>
        </ul>
        <p v-if="note" class="labinux-plan-provided">{{ note }}</p>
      </section>

      <section class="labinux-panel labinux-machines" aria-labelledby="org-machines-title" data-testid="org-machines">
        <div>
          <h2 id="org-machines-title" class="labinux-panel-title">{{ t('organizationPlan.machines') }}</h2>
          <p class="labinux-panel-intro">
            {{ source === 'none' ? t('organizationPlan.noMachinesNoPlan') : t('organizationPlan.running', { n: running.length }, running.length) }}
          </p>
        </div>
        <div v-if="running.length" class="labinux-table-scroll">
          <table class="labinux-panel-table labinux-machines-table">
            <thead>
              <tr>
                <th scope="col">{{ t('organizationPlan.member') }}</th>
                <th scope="col">{{ t('organizationPlan.lab') }}</th>
                <th scope="col">{{ t('organizationPlan.size') }}</th>
                <th scope="col">{{ t('organizationPlan.left') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="machine in running" :key="machine.session_id">
                <td class="is-lead">{{ nameOf(machine.user_id) }}</td>
                <td>{{ machine.lab_title || '—' }}</td>
                <td>{{ machine.machine_size }}</td>
                <td>{{ formatTimeLeft(machine.expires_at, locale) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { Check, CircleAlert } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { memberName, useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { usePlanFormatters } from '../../composables/usePlanFormatters'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useOrganizationSubscriptionsStore } from '../../stores/organizationSubscriptions'
import { useCurrentUserStore } from '../../stores/currentUser'
import { terminalService } from '../../services/domain/terminal'
import { isSessionActive } from '../../utils/sessionState'
import { formatTimeLeft } from '../../utils/quotaFormatters'
import { organizationName } from '../../utils/organizationName'
import type { OrgTerminalUsage } from '../../types/terminal'
import type { OrganizationSubscription, SubscriptionPlan } from '../../types'

interface OrganizationMachine { session_id: string, user_id: string, state: string, machine_size: string, expires_at: string, lab_title?: string }

const { t, locale } = useTranslations({
  en: {
    organizationPlan: {
      title: 'Plan and usage',
      intro: 'The machines the members can start, and the ones running right now.',
      plan: '{name} plan',
      pillDirect: 'Paid directly',
      pillOwner: "{owner}'s plan",
      pillStopped: 'Stopped',
      direct: 'Paid directly to Labinux by {organization}, until {date}',
      owner: "This is the plan of {owner}, owner of the organisation. Each member starts their machines within this plan's limits.",
      stoppedLine: 'The organisation has no plan any more.',
      stopped: "The plan of {owner} has stopped. The classes stay visible, but nobody can start a machine in the organisation any more.",
      resume: 'Take a plan again',
      manage: 'Manage in My account',
      noteDirect: 'You pay this plan directly to Labinux. To change it, contact us.',
      noteOwner: 'This is your personal plan: if you change it, the whole organisation changes with you.',
      noteManager: 'To change this plan, ask {owner}, owner of the organisation.',
      machines: 'Machines running',
      running: '{n} machine started by members of the organisation. | {n} machines started by members of the organisation.',
      noMachinesNoPlan: 'None: the organisation has no plan any more.',
      member: 'Member',
      lab: 'Lab',
      size: 'Size',
      left: 'Stops in',
      loadError: 'Labinux could not read the plan of the organisation.'
    }
  },
  fr: {
    organizationPlan: {
      title: 'Offre et usage',
      intro: 'Les machines que les membres peuvent lancer, et celles qui tournent en ce moment.',
      plan: 'Offre {name}',
      pillDirect: 'Payée en direct',
      pillOwner: 'Offre de {owner}',
      pillStopped: 'Arrêtée',
      direct: "Payée directement à Labinux par {organization}, jusqu'au {date}",
      owner: "C'est l'offre de {owner}, propriétaire de l'organisation. Chaque membre lance ses machines dans les limites de cette offre.",
      stoppedLine: "L'organisation n'a plus d'offre.",
      stopped: "L'offre de {owner} s'est arrêtée. Les classes restent visibles, mais personne ne peut plus lancer de machine dans l'organisation.",
      resume: 'Reprendre une offre',
      manage: 'Gérer dans Mon compte',
      noteDirect: 'Vous réglez cette offre directement auprès de Labinux. Pour la modifier, contactez-nous.',
      noteOwner: "C'est votre offre personnelle : si vous en changez, toute l'organisation en change avec vous.",
      noteManager: "Pour changer cette offre, adressez-vous à {owner}, propriétaire de l'organisation.",
      machines: 'Machines en marche',
      running: "{n} machine lancée par des membres de l'organisation. | {n} machines lancées par des membres de l'organisation.",
      noMachinesNoPlan: "Aucune : l'organisation n'a plus d'offre.",
      member: 'Membre',
      lab: 'Lab',
      size: 'Taille',
      left: "S'arrête dans",
      loadError: "Labinux n'a pas pu lire l'offre de l'organisation."
    }
  }
})

const { organizationId, organization, isOpen, load } = useOrganizationPage('plan')
const { current, load: loadMembers } = useOrganizationMembers(() => organizationId.value)
// ocf-core reads the plan of the organisation's owner (org.OwnerUserID), not of
// whoever passes the owner's checks: a platform administrator does too.
const isPlanOwner = computed(() => !!organization.value && organization.value.owner_user_id === useCurrentUserStore().userId)
const orgSubscriptions = useOrganizationSubscriptionsStore()
const { derivePlanBullets } = usePlanFormatters()
const { formatDate } = useFormatters()

const isLoaded = ref(false)
const subscription = ref<OrganizationSubscription | null>(null)
const usage = ref<OrgTerminalUsage | null>(null)
const usageFailed = ref(false)
const ownerPlan = ref<SubscriptionPlan | null>(null)
const machines = ref<OrganizationMachine[]>([])

/**
 * Where the plan comes from. An organisation subscription is paid directly;
 * without one, ocf-core resolves the owner's plan in the organisation
 * (GET terminal-usage), "unknown" when the owner has none.
 */
const source = computed<'direct' | 'owner' | 'none'>(() => {
  if (subscription.value) return 'direct'
  return usage.value && usage.value.plan_name !== 'unknown' ? 'owner' : 'none'
})

const ownerName = computed(() => nameOf(organization.value?.owner_user_id ?? ''))
const planName = computed(() => subscription.value?.subscription_plan?.name ?? (source.value === 'owner' ? usage.value!.plan_name : ''))

const pill = computed(() => ({
  direct: t('organizationPlan.pillDirect'),
  owner: t('organizationPlan.pillOwner', { owner: ownerName.value }),
  none: t('organizationPlan.pillStopped'),
}[source.value]))

const sourceLine = computed(() => ({
  direct: t('organizationPlan.direct', { organization: organization.value ? organizationName(organization.value) : '', date: formatDate(subscription.value?.current_period_end) }),
  owner: t('organizationPlan.owner', { owner: ownerName.value }),
  none: t('organizationPlan.stoppedLine'),
}[source.value]))

const note = computed(() => {
  if (source.value === 'direct') return t('organizationPlan.noteDirect')
  if (source.value === 'none') return ''
  return isPlanOwner.value ? t('organizationPlan.noteOwner') : t('organizationPlan.noteManager', { owner: ownerName.value })
})

// What the plan gives: the organisation's own plan, or the owner's, which only
// the owner can read (GET features answers with the caller's plan).
const bullets = computed(() => {
  const plan = subscription.value?.subscription_plan ?? ownerPlan.value
  return plan ? derivePlanBullets(plan) : []
})

const running = computed(() => machines.value.filter(isSessionActive))
function nameOf(userId: string) {
  const member = current.value.find(m => m.user_id === userId)
  return usage.value?.users.find(u => u.user_id === userId)?.display_name ?? (member ? memberName(member) : userId)
}

onMounted(async () => {
  // Only the owner can read the owner's plan, known once the space is loaded.
  await load()
  const id = organizationId.value
  const [sub, orgUsage, plan, sessions] = await Promise.all([
    orgSubscriptions.loadOrganizationSubscription(id).catch(() => null),
    terminalService.getOrgTerminalUsage(id).catch(() => null),
    isPlanOwner.value ? orgSubscriptions.loadOrganizationFeatures(id).catch(() => null) : null,
    axios.get(`/organizations/${id}/terminal-sessions`).then(r => r.data?.sessions ?? [], () => []),
    loadMembers(),
  ])
  subscription.value = sub
  usage.value = orgUsage
  // Without a direct subscription, the owner's plan is read from here: a failed
  // read is no answer, not a stopped plan.
  usageFailed.value = !sub && !orgUsage
  ownerPlan.value = plan as SubscriptionPlan | null
  machines.value = sessions
  isLoaded.value = true
})
</script>

<style scoped>
.labinux-machines {
  gap: 12px;
}

.labinux-machines-table {
  min-width: 560px;
}
</style>
