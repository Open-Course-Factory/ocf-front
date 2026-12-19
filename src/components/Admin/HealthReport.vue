<!-- The Rapport layout (board 460): what a set of items promises and cannot
     deliver. A count of the problems by severity, then one block per item and
     its findings. With `bare` it sits in a page's tab, under the page's own
     title and refresh: it drops its own. -->
<script setup lang="ts" generic="T extends HealthReportItem">
import { ref, onMounted, computed, type Ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { CircleCheck, RefreshCw, TriangleAlert } from 'lucide-vue-next'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import StateLabel from '../Common/StateLabel.vue'
import { extractErrorMessage } from '../../utils/formatters'
import { useTranslations } from '../../composables/useTranslations'

export interface HealthFinding {
  code?: string
  severity: string
}

export interface HealthReportItem {
  findings: HealthFinding[]
}

const props = withDefaults(defineProps<{
  i18nPrefix: string
  load: () => Promise<T[]>
  itemKey: (item: T) => string
  bare?: boolean
  /** The severities counted above the report, in that order. Advisories are
   *  never counted: they are not faults, and counting them would overstate how
   *  much is wrong on a page an operator opens to triage. */
  countedSeverities?: string[]
}>(), { bare: false, countedSeverities: () => ['blocking', 'warning'] })

const { t, te } = useI18n()
const { t: own } = useTranslations({
  en: { healthReport: { loading: 'Reading the report…' } },
  fr: { healthReport: { loading: 'Lecture du rapport…' } }
})
const label = (key: string, named: Record<string, unknown> = {}, plural?: number) =>
  plural === undefined ? t(`${props.i18nPrefix}.${key}`, named) : t(`${props.i18nPrefix}.${key}`, named, plural)

defineSlots<{
  'card-header'(props: { item: T }): unknown
  'card-meta'(props: { item: T }): unknown
  finding(props: { finding: T['findings'][number]; item: T }): unknown
}>()

const report = ref([]) as Ref<T[]>
const loading = ref(true)
const error = ref('')

const counts = computed(() => props.countedSeverities.map((severity) => {
  const n = report.value.reduce((total, item) => total + item.findings.filter(f => f.severity === severity).length, 0)
  return { severity, text: label(`count.${severity}`, { n }, n) }
}))

const TONES: Record<string, 'danger' | 'warning'> = { blocking: 'danger', high: 'danger', warning: 'warning', medium: 'warning' }
const toneOf = (severity: string) => TONES[severity] ?? 'muted'

function severityLabel(severity: string): string {
  return label(te(`${props.i18nPrefix}.${severity}`) ? severity : 'warning')
}

async function refresh() {
  loading.value = true
  error.value = ''
  try {
    report.value = (await props.load()) || []
  } catch (e: any) {
    error.value = extractErrorMessage(e, label('loadError'))
  } finally {
    loading.value = false
  }
}

onMounted(refresh)
defineExpose({ refresh })
</script>

<template>
  <component :is="bare ? 'div' : PageFrame" class="labinux-report" :class="{ 'is-bare': bare }">
    <PageHeader v-if="!bare" :title="label('title')" :intro="label('subtitle')">
      <button type="button" class="labinux-btn" data-testid="health-refresh" :disabled="loading" @click="refresh">
        <RefreshCw :size="16" :class="{ 'ocf-spin': loading }" aria-hidden="true" />
        {{ label('refresh') }}
      </button>
    </PageHeader>

    <p v-if="error" class="labinux-report-error" role="alert">
      <TriangleAlert :size="18" aria-hidden="true" />
      <span>{{ error }}</span>
    </p>

    <p v-else-if="loading && !report.length" class="labinux-report-loading">{{ own('healthReport.loading') }}</p>

    <section v-else-if="report.length === 0" class="labinux-panel labinux-report-clear" data-testid="health-clear">
      <p class="labinux-report-clear-title">
        <CircleCheck :size="20" aria-hidden="true" />
        {{ label('allWell') }}
      </p>
      <p class="labinux-report-clear-hint">{{ label('allWellHint') }}</p>
    </section>

    <template v-else>
      <p class="labinux-report-counts">
        <StateLabel v-for="count in counts" :key="count.severity" :tone="toneOf(count.severity)" data-testid="health-count">{{ count.text }}</StateLabel>
      </p>

      <section v-for="item in report" :key="itemKey(item)" class="labinux-report-item" :class="{ 'labinux-panel': !bare }" data-testid="health-item">
        <div v-if="$slots['card-header']" class="labinux-report-item-head">
          <slot name="card-header" :item="item" />
        </div>
        <slot name="card-meta" :item="item" />

        <ul class="labinux-report-findings">
          <li v-for="(finding, index) in item.findings" :key="index" class="labinux-report-finding" data-testid="health-finding">
            <StateLabel :tone="toneOf(finding.severity)" class="labinux-report-severity" data-testid="health-severity">{{ severityLabel(finding.severity) }}</StateLabel>
            <span class="labinux-report-sentence" data-testid="health-sentence"><slot name="finding" :finding="finding" :item="item" /></span>
          </li>
        </ul>
      </section>
    </template>
  </component>
</template>

<style scoped>
.labinux-report.is-bare {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.labinux-report-error {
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

.labinux-report-loading {
  margin: 0;
  color: var(--color-text-muted);
}

.labinux-report-clear {
  gap: 6px;
}

.labinux-report-clear-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0;
  color: var(--color-success-text);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
}

.labinux-report-clear-hint {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-report-counts {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin: 0;
}

.labinux-report-counts .labinux-state {
  width: auto;
}

.labinux-report-item {
  gap: 10px;
  padding-bottom: 8px;
}

.labinux-report.is-bare .labinux-report-item {
  display: flex;
  flex-direction: column;
}

.labinux-report-item-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}

/* Slot content is compiled in the page's scope, so the report reaches it
   through :slotted(). */
.labinux-report-item-head :slotted(h2) {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.125rem;
  font-weight: var(--font-weight-bold);
}

:slotted(.labinux-report-meta) {
  margin: -6px 0 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-report-findings {
  display: flex;
  flex-direction: column;
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-report-finding {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 16px;
  padding: 10px 0;
  border-top: var(--border-width-thin) solid var(--color-bg-tertiary);
}

.labinux-report-severity {
  flex: 0 0 140px;
}

.labinux-report-sentence {
  flex: 1 1 420px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}
</style>
