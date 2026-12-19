<!-- Vue d'ensemble (board 457, Overview): the organisation and the person's role
     in it, a few figures, its classes, and whom to contact. A manager also sees
     the coming erasures of former learners and the plan in use. -->
<template>
  <PageFrame>
    <section v-if="isLoaded && !organization" class="labinux-panel" data-testid="overview-missing">
      <h1 class="labinux-panel-title">{{ t('organizationOverview.missing') }}</h1>
      <router-link to="/organizations">{{ t('organizationOverview.back') }}</router-link>
    </section>

    <template v-else-if="isOpen && organization">
      <header>
        <div class="labinux-overview-title">
          <h1>{{ organizationName(organization) }}</h1>
          <AdminBadge v-if="showAdminBadge" />
          <span v-else-if="role" class="labinux-pill" data-testid="overview-role">{{ t('organizationOverview.role', { role: roleLabel(role) }) }}</span>
        </div>
        <p v-if="organization.description" class="labinux-overview-description">{{ organizationDescription(organization) }}</p>
      </header>

      <div v-if="canManage && erasures.count" class="labinux-notice is-warning" role="status" data-testid="overview-erasures">
        <CircleAlert :size="20" aria-hidden="true" />
        <p>{{ t('organizationOverview.erasures', { n: erasures.count, date: formatDate(erasures.date) }, erasures.count) }}</p>
        <router-link v-if="pages.includes('proofs')" :to="pagePath('proofs')" class="labinux-btn">{{ t('organizationOverview.seeProofs') }}</router-link>
      </div>

      <div class="labinux-overview-figures">
        <component :is="figure.page ? 'router-link' : 'div'" v-for="figure in figures" :key="figure.label" :to="figure.page ? pagePath(figure.page) : undefined" class="labinux-overview-figure" data-testid="overview-figure">
          <span class="labinux-overview-figure-value">{{ figure.value }}</span>
          <span>{{ figure.label }}</span>
        </component>
      </div>

      <div class="labinux-overview-columns">
        <section class="labinux-panel labinux-overview-classes" aria-labelledby="overview-classes-title">
          <div class="labinux-overview-head">
            <h2 id="overview-classes-title" class="labinux-panel-title" data-testid="overview-classes-title">{{ canManage ? t('organizationOverview.classes') : t('organizationOverview.yourClasses') }}</h2>
            <router-link v-if="pages.includes('classes')" :to="pagePath('classes')">{{ t('organizationOverview.allClasses') }}</router-link>
          </div>
          <table v-if="shownClasses.length" class="labinux-panel-table">
            <tbody>
              <tr v-for="c in shownClasses" :key="c.id" data-testid="overview-class">
                <td class="is-lead">{{ c.display_name || c.name }}</td>
                <td>{{ nameOf(c.owner_user_id) }}</td>
                <td>{{ periodOf(c) }}</td>
                <td class="is-action"><ClassPhasePill :group="c" /></td>
              </tr>
            </tbody>
          </table>
          <p v-else class="labinux-panel-intro">{{ t('organizationOverview.noClass') }}</p>
        </section>

        <section class="labinux-panel labinux-overview-contact" aria-labelledby="overview-contact-title" data-testid="overview-contact">
          <h2 id="overview-contact-title" class="labinux-panel-title">{{ t('organizationOverview.contact') }}</h2>
          <ul class="labinux-overview-people">
            <li v-for="person in contacts" :key="person.id">
              <strong>{{ memberName(person) }}</strong>
              <span>{{ roleLabel(person.role) }} · {{ person.user?.email }}</span>
            </li>
          </ul>
          <p class="labinux-panel-intro">{{ planLine }}</p>
        </section>
      </div>
    </template>
  </PageFrame>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { CircleAlert } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import ClassPhasePill from '../Organizations/ClassPhasePill.vue'
import { useOrganizationPage } from '../../composables/useOrganizationSpace'
import { memberName, useOrganizationMembers } from '../../composables/useOrganizationMembers'
import { useOrganizationRoleLabel } from '../../composables/useOrganizationRoleLabel'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useCurrentUserStore } from '../../stores/currentUser'
import { teacherService } from '../../services/domain/scenario'
import { terminalService } from '../../services/domain/terminal'
import { organizationPagePath, type OrganizationPage } from '../../router/organizationPages'
import { isSessionActive } from '../../utils/sessionState'
import { classPeriod } from '../../utils/classPhase'
import type { ClassGroup } from '../../types/group'
import { organizationDescription, organizationName } from '../../utils/organizationName'

const CLASSES_SHOWN = 5

const { t } = useTranslations({
  en: {
    organizationOverview: {
      missing: 'Labinux cannot find this organisation',
      back: 'Back to your organisations',
      role: 'Your role: {role}',
      erasures: 'Labinux will erase the account of {n} former learner on {date}. If you need their certificates, download them before that date. | Labinux will erase the accounts of {n} former learners on {date}. If you need their certificates, download them before that date.',
      seeProofs: 'See the training records',
      members: 'member | members',
      classesCount: 'class | classes',
      labs: 'lab | labs',
      machines: 'machine running | machines running',
      teaching: 'class you teach | classes you teach',
      sharedLabs: 'shared lab | shared labs',
      followed: 'class followed | classes followed',
      classes: 'Classes',
      yourClasses: 'Your classes',
      allClasses: 'All the classes',
      period: 'from {first} to {last}',
      noClass: 'No class yet.',
      contact: 'Whom to contact',
      planLine: 'The organisation uses the {plan} plan of {owner}.',
      askThem: 'To get access, join a class or ask about the organisation, write to one of them.'
    }
  },
  fr: {
    organizationOverview: {
      missing: 'Labinux ne trouve pas cette organisation',
      back: 'Revenir à vos organisations',
      role: 'Votre rôle : {role}',
      erasures: "Labinux effacera le compte de {n} ancien apprenant le {date}. Si vous avez besoin de ses attestations, téléchargez-les avant cette date. | Labinux effacera le compte de {n} anciens apprenants le {date}. Si vous avez besoin de leurs attestations, téléchargez-les avant cette date.",
      seeProofs: 'Voir les preuves de formation',
      members: 'membre | membres',
      classesCount: 'classe | classes',
      labs: 'lab | labs',
      machines: 'machine en marche | machines en marche',
      teaching: 'classe où vous enseignez | classes où vous enseignez',
      sharedLabs: 'lab partagé | labs partagés',
      followed: 'classe suivie | classes suivies',
      classes: 'Classes',
      yourClasses: 'Vos classes',
      allClasses: 'Toutes les classes',
      period: 'du {first} au {last}',
      noClass: "Aucune classe pour l'instant.",
      contact: 'Qui contacter',
      planLine: "L'organisation utilise le plan {plan} de {owner}.",
      askThem: "Pour obtenir un accès, rejoindre une classe ou poser une question sur l'organisation, écrivez à l'un d'eux."
    }
  }
})

const { organizationId, organization, role, canManage, canTeach, showAdminBadge, pages, isLoaded, isOpen, load } = useOrganizationPage('overview')
const { current, former, classes, owner, classesOf, load: loadMembers } = useOrganizationMembers(() => organizationId.value)
const { roleLabel } = useOrganizationRoleLabel()
const { formatDate } = useFormatters()
const me = useCurrentUserStore().userId

const labCount = ref(0)
const runningCount = ref(0)
const planName = ref('')

const pagePath = (page: OrganizationPage) => organizationPagePath(organizationId.value, page)
const nameOf = (userId: string) => {
  const member = current.value.find(m => m.user_id === userId)
  return member ? memberName(member) : ''
}

function periodOf(group: ClassGroup) {
  const period = classPeriod(group)
  return period ? t('organizationOverview.period', { first: formatDate(period.first), last: formatDate(period.last) }) : ''
}

const openClasses = computed(() => classes.value.filter(c => !c.archived_at))
const myClasses = computed(() => classesOf(me))
const shownClasses = computed(() => (canManage.value ? classes.value : myClasses.value).slice(0, CLASSES_SHOWN))

const figures = computed(() => {
  const count = (key: string, n: number, page?: OrganizationPage) => ({ value: n, label: t(`organizationOverview.${key}`, {}, n), page })
  if (canManage.value) {
    return [count('members', current.value.length, 'members'), count('classesCount', openClasses.value.length, 'classes'), count('labs', labCount.value, 'labs'), count('machines', runningCount.value, 'plan')]
  }
  if (canTeach.value) {
    return [count('teaching', myClasses.value.length, 'classes'), count('sharedLabs', labCount.value, 'labs'), count('members', current.value.length, 'members')]
  }
  return [count('followed', myClasses.value.length), count('members', current.value.length, 'members')]
})

// The coming erasures: how many former learners, and the first date.
const erasures = computed(() => {
  const dates = former.value.map(m => m.scheduled_erasure_at).filter((d): d is string => !!d).sort()
  return { count: dates.length, date: dates[0] ?? '' }
})

// The owner first, then the managers.
const contacts = computed(() => ['owner', 'manager'].flatMap(r => current.value.filter(m => m.role === r)))
const planLine = computed(() => (canManage.value && planName.value && owner.value
  ? t('organizationOverview.planLine', { plan: planName.value, owner: memberName(owner.value) })
  : t('organizationOverview.askThem')))

onMounted(async () => {
  // What to read depends on the person's role, known once the space is loaded.
  await load()
  const id = organizationId.value
  const requests: Promise<unknown>[] = [loadMembers()]
  if (canTeach.value) {
    requests.push(teacherService.orgListScenarios(id).then(labs => { labCount.value = labs.length }, () => {}))
  }
  if (canManage.value) {
    requests.push(
      axios.get(`/organizations/${id}/terminal-sessions`)
        .then(r => { runningCount.value = (r.data?.sessions ?? []).filter(isSessionActive).length }, () => {}),
      terminalService.getOrgTerminalUsage(id)
        .then(usage => { planName.value = usage.plan_name === 'unknown' ? '' : usage.plan_name }, () => {}),
    )
  }
  await Promise.all(requests)
})
</script>

<style scoped>
.labinux-overview-title {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}

.labinux-overview-title h1 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-2xl);
}

.labinux-overview-description {
  margin: 2px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-overview-figures {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.labinux-overview-figure {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 18px 20px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
  text-decoration: none;
}

.labinux-overview-figure-value {
  color: var(--color-text-primary);
  font-size: 1.75rem;
  font-weight: var(--font-weight-bold);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

.labinux-overview-columns {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.labinux-overview-classes {
  flex: 2 1 520px;
  min-width: 0;
  gap: 12px;
}

.labinux-overview-contact {
  flex: 1 1 300px;
  min-width: 0;
  gap: 12px;
}

.labinux-overview-head {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.labinux-overview-head h2 {
  flex: 1;
}

.labinux-overview-people {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-overview-people li {
  display: flex;
  flex-direction: column;
}

.labinux-overview-people strong {
  color: var(--color-text-primary);
}

.labinux-overview-people span {
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

@media (max-width: 900px) {
  .labinux-overview-figures {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
