<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The access rules, read only (board 460): four tabs, loaded the first time
 * they open. The checks are the Rapport layout (HealthReport, bare).
 */
-->

<template>
  <PageFrame>
    <PageHeader :title="t('securityPage.title')" :intro="t('securityPage.intro')">
      <button type="button" class="labinux-btn" data-testid="security-refresh" :disabled="store.isLoading" @click="refreshCurrentTab">
        <RefreshCw :size="16" :class="{ 'ocf-spin': store.isLoading }" aria-hidden="true" />
        {{ t('securityPage.refresh') }}
      </button>
    </PageHeader>

    <section class="labinux-panel labinux-security-panel">
      <TabStrip :model-value="activeTab" :tabs="tabs" :aria-label="t('securityPage.tabsLabel')" @update:model-value="switchTab" />

      <p v-if="store.isLoading && activeTab !== 'checks'" class="labinux-security-muted">{{ t('securityPage.loading') }}</p>
      <p v-else-if="store.error && activeTab !== 'checks'" class="labinux-security-error" role="alert">
        <TriangleAlert :size="18" aria-hidden="true" />
        <span>{{ store.error }}</span>
      </p>

      <!-- Règles -->
      <div v-else-if="activeTab === 'rules'" id="panel-rules" role="tabpanel" aria-labelledby="tab-rules" class="labinux-security-tab">
        <template v-if="store.policyOverview">
          <div class="labinux-security-toolbar">
            <label for="rule-search" class="ocf-sr-only">{{ t('securityPage.rules.searchLabel') }}</label>
            <input
              id="rule-search"
              v-model="ruleQuery"
              type="search"
              class="labinux-input labinux-security-search"
              :placeholder="t('securityPage.rules.searchHint')"
              data-testid="rule-search"
            />
            <span class="labinux-security-muted">{{ t('securityPage.rules.count', { n: store.policyOverview.total_policies }, store.policyOverview.total_policies) }}</span>
          </div>
          <div v-for="subject in shownSubjects" :key="subject.key" class="labinux-security-subject" data-testid="rule-subject">
            <button
              type="button"
              class="labinux-security-subject-head"
              :aria-expanded="subject.open"
              @click="toggleSubject(subject.key)"
            >
              <ChevronRight :size="16" class="labinux-security-chevron" :class="{ 'is-open': subject.open }" aria-hidden="true" />
              <span class="labinux-security-subject-name">{{ subject.name }}</span>
              <code v-if="subject.name !== subject.id">{{ subject.id }}</code>
              <span class="labinux-security-muted labinux-security-subject-count">{{ t('securityPage.rules.count', { n: subject.total }, subject.total) }}</span>
            </button>
            <div v-if="subject.open" class="labinux-security-subject-rules">
              <RuleTable :rules="subject.rules" />
            </div>
          </div>
          <p v-if="!shownSubjects.length" class="labinux-security-muted">{{ t('securityPage.rules.noMatch') }}</p>
        </template>
        <p v-else class="labinux-security-muted">{{ t('securityPage.noData') }}</p>
      </div>

      <!-- Droits d'un utilisateur -->
      <div v-else-if="activeTab === 'user'" id="panel-user" role="tabpanel" aria-labelledby="tab-user" class="labinux-security-tab">
        <div class="labinux-security-lookup">
          <div class="labinux-field labinux-security-lookup-field">
            <span class="labinux-field-label">{{ t('securityPage.user.label') }}</span>
            <UserSearchInput
              v-model="userSearchId"
              v-model:query="userSearchQuery"
              :placeholder="t('securityPage.user.placeholder')"
              @keyup.enter="searchUserPermissions"
            />
            <span class="labinux-field-help">{{ t('securityPage.user.hint') }}</span>
          </div>
          <button
            type="button"
            class="labinux-btn is-primary"
            data-testid="user-rights-show"
            :disabled="!userSearchId.trim() && !userSearchQuery.trim()"
            @click="searchUserPermissions"
          >{{ t('securityPage.user.show') }}</button>
        </div>

        <template v-if="store.userPermissions">
          <div class="labinux-security-pills">
            <span v-if="store.userPermissions.is_system_admin" class="labinux-pill is-danger">{{ t('securityPage.user.systemAdmin') }}</span>
            <span v-for="role in store.userPermissions.roles" :key="role" class="labinux-pill">{{ role }}</span>
          </div>
          <ul class="labinux-security-flags">
            <li v-for="flag in userFlags" :key="flag.key">
              {{ flag.label }}{{ t('securityPage.user.colon') }}
              <strong :class="flag.value ? 'is-yes' : 'is-no'">{{ flag.value ? t('securityPage.user.yes') : t('securityPage.user.no') }}</strong>
            </li>
          </ul>
          <RuleTable v-if="store.userPermissions.permissions.length" :rules="store.userPermissions.permissions" />
          <p v-else class="labinux-security-muted">{{ t('securityPage.user.noRules') }}</p>
          <p v-if="store.userPermissions.aggregated_features.length" class="labinux-security-features">
            <strong>{{ t('securityPage.user.features') }}</strong>{{ ' ' }}{{ store.userPermissions.aggregated_features.join(', ') }}
          </p>
        </template>
      </div>

      <!-- Entités et rôles -->
      <div v-else-if="activeTab === 'matrix'" id="panel-matrix" role="tabpanel" aria-labelledby="tab-matrix" class="labinux-security-tab">
        <template v-if="store.entityRoleMatrix?.entities.length">
          <p class="labinux-security-muted">{{ t('securityPage.matrix.intro') }}</p>
          <div class="labinux-table-scroll">
            <table class="labinux-panel-table labinux-security-matrix">
              <thead>
                <tr>
                  <th scope="col" class="is-sticky">{{ t('securityPage.matrix.entity') }}</th>
                  <th v-for="role in allRoles" :key="role" scope="col">{{ role }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="entity in store.entityRoleMatrix.entities" :key="entity.entity_name">
                  <th scope="row" class="is-sticky">{{ entity.entity_name }}</th>
                  <td v-for="role in allRoles" :key="role">
                    <MethodPills :methods="entity.role_methods[role] || []" />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
        <p v-else class="labinux-security-muted">{{ t('securityPage.noData') }}</p>
      </div>

      <!-- Vérifications -->
      <div v-else id="panel-checks" role="tabpanel" aria-labelledby="tab-checks" class="labinux-security-tab">
        <HealthReport
          ref="checksReport"
          bare
          i18n-prefix="securityChecks"
          :load="loadChecks"
          :item-key="() => 'checks'"
          :counted-severities="['high', 'medium', 'low', 'info']"
        >
          <template #finding="{ finding }">
            {{ finding.category }}{{ t('securityPage.user.colon') }}{{ finding.description }}
            <code v-if="finding.details" class="labinux-security-detail">{{ finding.details }}</code>
          </template>
        </HealthReport>
      </div>
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, h, type FunctionalComponent } from 'vue'
import { ChevronRight, RefreshCw, TriangleAlert } from 'lucide-vue-next'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import TabStrip from '../../Common/TabStrip.vue'
import UserSearchInput from '../../Common/UserSearchInput.vue'
import HealthReport from '../../Admin/HealthReport.vue'
import { useTranslations } from '../../../composables/useTranslations'
import { useSecurityAdminStore, type HealthFinding, type PolicyRule } from '../../../stores/securityAdmin'

type Tab = 'rules' | 'user' | 'matrix' | 'checks'

const { t } = useTranslations({
  en: {
    securityPage: {
      title: 'Security',
      intro: 'This page shows the access rules and checks that they hold together. It changes nothing.',
      refresh: 'Refresh',
      tabsLabel: 'Views of security',
      loading: 'Loading…',
      noData: 'Nothing to show.',
      tabs: { rules: 'Rules', user: 'A user\'s rights', matrix: 'Entities and roles', checks: 'Checks' },
      rules: {
        searchLabel: 'Search a rule',
        searchHint: 'Search a role, a user or a route',
        count: '{n} rule | {n} rule | {n} rules',
        noMatch: 'No rule matches this search.',
        route: 'Route',
        methods: 'Methods'
      },
      user: {
        label: 'User',
        placeholder: 'Name or address',
        hint: 'Type at least two letters of the name or the address, or paste an identifier.',
        show: 'Show their rights',
        systemAdmin: 'Platform administrator',
        canCreateOrg: 'Can create an organisation',
        canCreateClass: 'Can create a class',
        hasSubscription: 'Has a subscription',
        colon: ': ',
        yes: 'yes',
        no: 'no',
        noRules: 'No rule gives this user a right.',
        features: 'Features on:'
      },
      matrix: {
        intro: 'Each cell shows the HTTP methods a role may use on an entity.',
        entity: 'Entity'
      }
    },
    securityChecks: {
      loadError: 'The checks could not be run.',
      allWell: 'The rules hold together.',
      allWellHint: 'No role without a rule, no route without a check, no rule pointing at a route that no longer exists.',
      high: 'High',
      medium: 'Medium',
      low: 'Low',
      info: 'Information',
      count: { high: 'High: {n}', medium: 'Medium: {n}', low: 'Low: {n}', info: 'Information: {n}' }
    }
  },
  fr: {
    securityPage: {
      title: 'Sécurité',
      intro: 'Cette page montre les règles d\'accès et vérifie qu\'elles tiennent ensemble. Elle ne modifie rien.',
      refresh: 'Actualiser',
      tabsLabel: 'Vues de la sécurité',
      loading: 'Chargement…',
      noData: 'Rien à afficher.',
      tabs: { rules: 'Règles', user: 'Droits d\'un utilisateur', matrix: 'Entités et rôles', checks: 'Vérifications' },
      rules: {
        searchLabel: 'Chercher une règle',
        searchHint: 'Chercher un rôle, un utilisateur ou une route',
        count: '{n} règle | {n} règle | {n} règles',
        noMatch: 'Aucune règle ne correspond à cette recherche.',
        route: 'Route',
        methods: 'Méthodes'
      },
      user: {
        label: 'Utilisateur',
        placeholder: 'Nom ou adresse',
        hint: 'Tapez au moins deux lettres du nom ou de l\'adresse, ou collez un identifiant.',
        show: 'Afficher ses droits',
        systemAdmin: 'Administrateur de la plateforme',
        canCreateOrg: 'Peut créer une organisation',
        canCreateClass: 'Peut créer une classe',
        hasSubscription: 'A un abonnement',
        colon: '\u00a0: ',
        yes: 'oui',
        no: 'non',
        noRules: 'Aucune règle ne donne de droit à cet utilisateur.',
        features: 'Fonctions activées\u00a0:'
      },
      matrix: {
        intro: 'Chaque case montre les méthodes HTTP qu\'un rôle peut utiliser sur une entité.',
        entity: 'Entité'
      }
    },
    securityChecks: {
      loadError: 'Impossible de lancer les vérifications.',
      allWell: 'Les règles tiennent ensemble.',
      allWellHint: 'Aucun rôle sans règle, aucune route sans vérification, aucune règle qui vise une route disparue.',
      high: 'Élevée',
      medium: 'Moyenne',
      low: 'Faible',
      info: 'Information',
      count: { high: 'Élevée\u00a0: {n}', medium: 'Moyenne\u00a0: {n}', low: 'Faible\u00a0: {n}', info: 'Information\u00a0: {n}' }
    }
  }
})

const store = useSecurityAdminStore()
const activeTab = ref<Tab>('rules')
const ruleQuery = ref('')
const openSubjects = ref<Record<string, boolean>>({})
const userSearchId = ref('')
const userSearchQuery = ref('')
const checksReport = ref<{ refresh: () => Promise<void> } | null>(null)

const tabs = computed(() => (['rules', 'user', 'matrix', 'checks'] as const).map(key => ({ key, label: t(`securityPage.tabs.${key}`) })))

/** One list of the role and user subjects, narrowed by the search: a subject
 *  whose name matches keeps all its rules; otherwise only its matching routes. */
const shownSubjects = computed(() => {
  const overview = store.policyOverview
  if (!overview) return []
  const q = ruleQuery.value.trim().toLowerCase()
  return [...overview.role_policies, ...overview.user_policies].flatMap((subject) => {
    const name = subject.subject_name || subject.subject
    const key = subject.subject
    const nameMatches = !q || name.toLowerCase().includes(q) || subject.subject.toLowerCase().includes(q)
    const rules = nameMatches ? subject.policies : subject.policies.filter(p => p.resource.toLowerCase().includes(q))
    if (!rules.length) return []
    return [{ key, name, id: subject.subject, total: subject.policies.length, rules, open: !!q || !!openSubjects.value[key] }]
  })
})

const userFlags = computed(() => {
  const p = store.userPermissions
  if (!p) return []
  return [
    { key: 'org', label: t('securityPage.user.canCreateOrg'), value: p.can_create_organization },
    { key: 'class', label: t('securityPage.user.canCreateClass'), value: p.can_create_group },
    { key: 'sub', label: t('securityPage.user.hasSubscription'), value: p.has_any_subscription }
  ]
})

const allRoles = computed(() => {
  const roles = new Set<string>()
  for (const entity of store.entityRoleMatrix?.entities ?? []) {
    for (const role of Object.keys(entity.role_methods)) roles.add(role)
  }
  return Array.from(roles).sort()
})

function toggleSubject(key: string) {
  openSubjects.value[key] = !openSubjects.value[key]
}

function switchTab(tab: string) {
  activeTab.value = tab as Tab
  store.error = ''
  if (tab === 'rules' && !store.policyOverview) store.fetchPolicyOverview()
  else if (tab === 'matrix' && !store.entityRoleMatrix) store.fetchEntityRoleMatrix()
}

function refreshCurrentTab() {
  store.error = ''
  if (activeTab.value === 'rules') store.fetchPolicyOverview()
  else if (activeTab.value === 'user' && userSearchId.value) store.fetchUserPermissions(userSearchId.value)
  else if (activeTab.value === 'matrix') store.fetchEntityRoleMatrix()
  else checksReport.value?.refresh()
}

/** The checks for HealthReport: one block holding every finding, none when all is well. */
async function loadChecks(): Promise<{ findings: HealthFinding[] }[]> {
  await store.fetchHealthChecks()
  if (store.error) throw new Error(store.error)
  const findings = store.healthChecks?.findings ?? []
  return findings.length ? [{ findings }] : []
}

function searchUserPermissions() {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  const query = userSearchQuery.value.trim()
  if (uuidRegex.test(query)) {
    store.fetchUserPermissions(query)
  } else if (userSearchId.value.trim()) {
    store.fetchUserPermissions(userSearchId.value.trim())
  }
}

// Picking a user looks their permissions up straight away.
watch(userSearchId, (id) => {
  if (id) searchUserPermissions()
})

onMounted(() => {
  if (!store.policyOverview) store.fetchPolicyOverview()
})

const METHOD_TONE: Record<string, string> = { GET: 'is-success', POST: 'is-info', PATCH: 'is-warning', PUT: 'is-warning', DELETE: 'is-danger' }

const MethodPills: FunctionalComponent<{ methods: string[] }> = ({ methods }) =>
  methods.map(m => h('span', { class: ['labinux-pill', 'labinux-security-method', METHOD_TONE[m.toUpperCase()] ?? ''] }, m))
MethodPills.props = ['methods']

const RuleTable: FunctionalComponent<{ rules: PolicyRule[] }> = ({ rules }) =>
  h('div', { class: 'labinux-table-scroll' }, h('table', { class: 'labinux-panel-table labinux-security-rules' }, [
    h('thead', h('tr', [
      h('th', { scope: 'col' }, t('securityPage.rules.route')),
      h('th', { scope: 'col' }, t('securityPage.rules.methods'))
    ])),
    h('tbody', rules.map(rule => h('tr', { key: rule.resource }, [
      h('td', [h('code', { 'data-testid': 'rule-route' }, rule.resource)]),
      h('td', h(MethodPills, { methods: rule.methods }))
    ])))
  ]))
RuleTable.props = ['rules']
</script>

<style scoped>
.labinux-security-panel {
  gap: 14px;
  padding-top: 8px;
}

.labinux-security-tab {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-security-muted {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-security-error {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin: 0;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-danger-border);
  border-radius: var(--border-radius-lg);
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.labinux-security-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.labinux-security-search {
  flex: 0 1 380px;
}

.labinux-security-toolbar .labinux-security-muted {
  margin-left: auto;
}

.labinux-security-subject {
  border-top: var(--border-width-thin) solid var(--color-bg-tertiary);
}

.labinux-security-subject-head {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 48px;
  padding: 0 8px;
  border: 0;
  border-radius: var(--border-radius-md);
  background: none;
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-control);
  text-align: left;
  cursor: pointer;
}

.labinux-security-subject-head:hover {
  background: var(--color-bg-tertiary);
}

.labinux-security-subject-head code {
  color: var(--color-text-muted);
}

.labinux-security-subject-name {
  font-weight: var(--font-weight-semibold);
}

.labinux-security-subject-count {
  margin-left: auto;
}

.labinux-security-chevron {
  flex: none;
  transition: transform var(--transition-fast);
}

.labinux-security-chevron.is-open {
  transform: rotate(90deg);
}

.labinux-security-subject-rules {
  padding: 0 8px 12px 34px;
}

.labinux-security-lookup {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 12px;
}

.labinux-security-lookup-field {
  flex: 0 1 420px;
}

.labinux-security-lookup > .labinux-btn {
  margin-top: 28px;
}

.labinux-security-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.labinux-security-flags {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 6px 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: var(--font-size-control);
}

.labinux-security-flags .is-yes {
  color: var(--color-success-text);
}

.labinux-security-flags .is-no {
  color: var(--color-danger-text);
}

.labinux-security-features {
  margin: 0;
  font-size: var(--font-size-control);
}

.labinux-security-matrix {
  min-width: 760px;
}

.labinux-security-matrix .is-sticky {
  position: sticky;
  left: 0;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  text-align: left;
}

:deep(.labinux-security-method) {
  display: inline-block;
  margin: 0 4px 4px 0;
  padding: 1px 8px;
  border-radius: var(--border-radius-sm);
  font-family: var(--font-family-code);
}

.labinux-security-detail {
  display: block;
  margin-top: 2px;
  color: var(--color-text-muted);
}
</style>
