<!-- Importer un fichier (board 457, Members "import"): one CSV of learners,
     checked by a dry run before anything is created, then the generated
     passwords to download. ocf-core refuses the whole file while a line is
     wrong, so the dialog never offers a partial import. -->
<template>
  <!-- Once the passwords are shown, only Fermer closes it: Escape or a stray
       click outside would lose them. -->
  <BaseModal :visible="visible" :title="t('importMembers.title')" size="large" :show-close="!hasCredentials" :close-on-overlay-click="!hasCredentials" @close="close">
    <div v-if="!result" class="labinux-form">
      <p class="labinux-import-lead">
        {{ t('importMembers.lead') }}
        <button type="button" class="labinux-import-link" @click="downloadExample">{{ t('importMembers.example') }}</button>
      </p>

      <div class="labinux-import-file">
        <span class="labinux-import-file-name">{{ store.usersFile?.name ?? t('importMembers.noFile') }}</span>
        <!-- The preview splits single-column names and spots a wrong separator. -->
        <button v-if="store.usersFile" type="button" class="labinux-btn is-small is-quiet" @click="isPreviewOpen = true">{{ t('importMembers.preview') }}</button>
        <button type="button" class="labinux-btn is-small is-quiet" @click="fileInput?.click()">
          {{ store.usersFile ? t('importMembers.changeFile') : t('importMembers.chooseFile') }}
        </button>
        <input ref="fileInput" type="file" accept=".csv,text/csv" class="ocf-sr-only" tabindex="-1" data-testid="import-file" @change="chooseFile" />
      </div>

      <p v-if="targetClass" class="labinux-panel-intro" data-testid="import-target">{{ t('importMembers.joins', { class: targetClass.display_name }) }}</p>
      <div v-else class="labinux-field">
        <label for="import-class" class="labinux-field-label">{{ t('importMembers.class') }}</label>
        <select id="import-class" v-model="store.targetGroupId" class="labinux-input" @change="check">
          <option v-for="c in classes ?? []" :key="c.id" :value="c.id">{{ c.display_name || c.name }}</option>
          <option value="">{{ t('importMembers.noClass') }}</option>
        </select>
      </div>

      <!-- Reserved: the report arriving never moves the fields above. -->
      <div class="labinux-import-report-slot">
        <p v-if="store.isValidating" class="labinux-panel-intro">{{ t('importMembers.checking') }}</p>
        <div v-else-if="report" class="labinux-notice" :class="report.errors.length ? 'is-warning' : 'is-info'" role="status" data-testid="import-report">
          <div class="labinux-import-report">
            <strong>{{ t('importMembers.lines', { n: lines }, lines) }}</strong>
            <span v-if="!report.errors.length">{{ t('importMembers.creates', { n: report.summary.users_created }, report.summary.users_created) }}</span>
            <span v-if="!report.errors.length && store.targetGroupId">{{ t('importMembers.addsToClass', { n: report.summary.memberships_created }, report.summary.memberships_created) }}</span>
            <span v-for="error in report.errors" :key="`${error.row}-${error.message}`">{{ t('importMembers.lineError', { row: error.row, message: error.message }) }}</span>
            <span v-if="report.errors.length">{{ t('importMembers.fixFile') }}</span>
          </div>
        </div>
      </div>

      <label class="labinux-check">
        <input v-model="store.verifyEmails" type="checkbox" @change="check" />
        <span>{{ t('importMembers.verifyEmails') }}<span class="labinux-field-help labinux-import-help">{{ t('importMembers.verifyEmailsHelp') }}</span></span>
      </label>
    </div>

    <div v-else class="labinux-form" data-testid="import-result">
      <div class="labinux-notice" :class="result.errors.length ? 'is-danger' : 'is-info'" role="status">
        <p>{{ result.errors.length ? t('importMembers.failed') : t('importMembers.done', { n: result.summary.users_created }, result.summary.users_created) }}</p>
      </div>
      <div v-if="hasCredentials" class="labinux-notice is-warning">
        <p>{{ t('importMembers.credentials') }}</p>
        <button type="button" class="labinux-btn" data-testid="import-credentials" @click="downloadCredentials">{{ t('importMembers.download') }}</button>
      </div>
    </div>

    <CSVPreview
      :visible="isPreviewOpen"
      :file="store.usersFile"
      :title="store.usersFile?.name ?? ''"
      :name-split="store.nameSplitPlan"
      @update:name-split="plan => { store.setNameSplitPlan(plan); check() }"
      @close="isPreviewOpen = false"
    />

    <template #footer>
      <template v-if="!result">
        <button type="button" class="labinux-btn" @click="close">{{ t('importMembers.cancel') }}</button>
        <button type="button" class="labinux-btn is-primary" :disabled="!canImport" data-testid="import-confirm" @click="runImport">
          {{ lines ? t('importMembers.import', { n: lines }, lines) : t('importMembers.importFile') }}
        </button>
      </template>
      <button v-else type="button" class="labinux-btn is-primary" @click="close">{{ t('importMembers.close') }}</button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import CSVPreview from '../BulkImport/CSVPreview.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useBulkImportStore } from '../../stores/bulkImport'
import { credentialsCsv } from '../../services/domain/bulkImport'
import { downloadCsv } from '../../utils/download'

const props = defineProps<{
  visible: boolean
  organizationId: string
  /** The classes the people can join; none is a choice too. */
  classes?: Array<{ id: string, name: string, display_name?: string }>
  /** Opened from a class's page: the people join that class, no choice. */
  targetClass?: { id: string, display_name: string }
}>()
const emit = defineEmits<{ close: [], imported: [] }>()

const { t } = useTranslations({
  en: {
    importMembers: {
      title: 'Import a file',
      lead: 'The CSV file holds one line per learner, with their name and their email address.',
      example: 'Download an example',
      noFile: 'No file chosen',
      chooseFile: 'Choose a file',
      changeFile: 'Change the file',
      preview: 'See the file',
      class: 'Add them to the class',
      joins: 'The people of the file join {class} and the organisation.',
      noClass: 'No class',
      checking: 'Labinux is checking the file…',
      lines: 'The file holds {n} line. | The file holds {n} lines.',
      creates: 'The import creates {n} account. | The import creates {n} accounts.',
      addsToClass: 'It adds {n} person to the class. | It adds {n} people to the class.',
      lineError: 'Line {row}: {message}',
      fixFile: 'Labinux imports nothing while a line is wrong: fix the file, then choose it again.',
      verifyEmails: 'Treat the addresses of the file as confirmed',
      verifyEmailsHelp: 'The learners do not confirm their address: the organisation vouches for them. Untick the box to have each one confirm theirs first.',
      cancel: 'Cancel',
      import: 'Import {n} person | Import {n} people',
      importFile: 'Import',
      done: 'Labinux created {n} account. | Labinux created {n} accounts.',
      failed: 'Labinux could not import the file.',
      credentials: 'Labinux made up the passwords of the new accounts. Download them now: Labinux cannot show them again.',
      download: 'Download the passwords',
      close: 'Close'
    }
  },
  fr: {
    importMembers: {
      title: 'Importer un fichier',
      lead: 'Le fichier CSV contient une ligne par apprenant, avec son nom et son adresse e-mail.',
      example: 'Télécharger un exemple',
      noFile: 'Aucun fichier choisi',
      chooseFile: 'Choisir un fichier',
      changeFile: 'Changer de fichier',
      preview: 'Voir le fichier',
      class: 'Les ajouter à la classe',
      joins: "Les personnes du fichier rejoignent {class} et l'organisation.",
      noClass: 'Aucune classe',
      checking: 'Labinux vérifie le fichier…',
      lines: 'Le fichier contient {n} ligne. | Le fichier contient {n} lignes.',
      creates: "L'import va créer {n} compte. | L'import va créer {n} comptes.",
      addsToClass: 'Il ajoute {n} personne à la classe. | Il ajoute {n} personnes à la classe.',
      lineError: 'Ligne {row} : {message}',
      fixFile: "Labinux n'importe rien tant qu'une ligne est fausse : corrigez le fichier, puis choisissez-le à nouveau.",
      verifyEmails: 'Considérer les adresses du fichier comme confirmées',
      verifyEmailsHelp: "Les apprenants n'ont pas à confirmer leur adresse : l'organisation se porte garante. Décochez la case pour que chacun confirme d'abord la sienne.",
      cancel: 'Annuler',
      import: 'Importer {n} personne | Importer {n} personnes',
      importFile: 'Importer',
      done: 'Labinux a créé {n} compte. | Labinux a créé {n} comptes.',
      failed: "Labinux n'a pas pu importer le fichier.",
      credentials: 'Labinux a choisi les mots de passe des nouveaux comptes. Téléchargez-les maintenant : Labinux ne pourra plus les afficher.',
      download: 'Télécharger les mots de passe',
      close: 'Fermer'
    }
  }
})

const store = useBulkImportStore()
const fileInput = ref<HTMLInputElement | null>(null)
const isPreviewOpen = ref(false)

const report = computed(() => store.validationResults)
const result = computed(() => store.importResults)
const hasCredentials = computed(() => !!result.value?.credentials?.length)
const lines = computed(() => {
  const s = report.value?.summary
  return s ? s.users_created + s.users_updated + s.users_skipped : 0
})
const canImport = computed(() => !!report.value && !report.value.errors.length && lines.value > 0 && !store.isValidating && !store.isImporting)

watch(() => props.visible, open => {
  if (!open) return
  store.reset()
  store.targetGroupId = props.targetClass?.id ?? props.classes?.[0]?.id ?? ''
}, { immediate: true })

function check() {
  if (store.usersFile) store.validateImport(props.organizationId)
}

function chooseFile(event: Event) {
  const input = event.target as HTMLInputElement
  store.setUsersFile(input.files?.[0] ?? null)
  input.value = ''
  check()
}

async function runImport() {
  if (await store.performImport(props.organizationId)) emit('imported')
}

function close() {
  store.reset()
  emit('close')
}

const downloadExample = () => downloadCsv('email,name\nmarie.dupont@example.com,DUPONT Marie\njean.martin@example.com,MARTIN Jean\n', 'labinux-import-example.csv')
const downloadCredentials = () => downloadCsv(credentialsCsv(result.value?.credentials ?? []), `labinux-passwords-${new Date().toISOString().slice(0, 10)}.csv`)
</script>

<style scoped>
.labinux-import-lead {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-base);
}

.labinux-import-link {
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-link);
  font: inherit;
  text-decoration: underline;
  cursor: pointer;
}

.labinux-import-file {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.labinux-import-file-name {
  flex: 1 1 240px;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-import-report-slot {
  min-height: 72px;
}

.labinux-import-report {
  display: flex;
  flex: 1 1 360px;
  flex-direction: column;
  gap: 6px;
  font-size: var(--font-size-control);
}

.labinux-import-report strong {
  color: var(--color-text-primary);
}

.labinux-import-help {
  display: block;
}
</style>
