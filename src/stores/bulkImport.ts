import { defineStore } from 'pinia'
import { ref } from 'vue'
import { bulkImportService, type ImportResponse } from '../services/domain/bulkImport'
import { importResponseFromError } from '../services/domain/bulkImportErrors'
import { useStoreTranslations } from '../composables/useTranslations'
import { emptyNameSplitPlan, prepareUsersFile, type NameSplitPlan } from '../utils/csvNameSplit'

const translations = {
  en: {
    bulkImport: {
      validateError: 'Labinux could not check the file.',
      importError: 'Labinux could not import the file.'
    }
  },
  fr: {
    bulkImport: {
      validateError: "Labinux n'a pas pu vérifier le fichier.",
      importError: "Labinux n'a pas pu importer le fichier."
    }
  }
}

/**
 * The import of Membres: one file of people, checked by a dry run, then
 * imported (user decision on #457: no groups or memberships file).
 */
export const useBulkImportStore = defineStore('bulkImport', () => {
  const { t } = useStoreTranslations(translations)

  const usersFile = ref<File | null>(null)
  const targetGroupId = ref<string>('')
  const verifyEmails = ref(true)
  const nameSplitPlan = ref<NameSplitPlan>(emptyNameSplitPlan())

  const isValidating = ref(false)
  const isImporting = ref(false)
  const validationResults = ref<ImportResponse | null>(null)
  const importResults = ref<ImportResponse | null>(null)

  function setUsersFile(file: File | null) {
    usersFile.value = file
    // Row overrides index the rows of the file they were made on.
    nameSplitPlan.value = { ...nameSplitPlan.value, overrides: {} }
  }

  function setNameSplitPlan(plan: NameSplitPlan) {
    nameSplitPlan.value = plan
  }

  const options = () => ({ targetGroup: targetGroupId.value || undefined, verifyEmails: verifyEmails.value })

  /** The dry run: what the import would do. True when no line is wrong. */
  async function validateImport(organizationId: string): Promise<boolean> {
    if (!usersFile.value) return false
    isValidating.value = true
    try {
      validationResults.value = await bulkImportService.validateImport(
        organizationId, await prepareUsersFile(usersFile.value, nameSplitPlan.value), options())
    } catch (err: unknown) {
      // A 400 carries the backend's per-row errors in the same shape as a dry run.
      validationResults.value = importResponseFromError(err, t('bulkImport.validateError'))
    } finally {
      isValidating.value = false
    }
    return validationResults.value.errors.length === 0
  }

  /** The import itself. True when it went through without an error. */
  async function performImport(organizationId: string): Promise<boolean> {
    if (!usersFile.value) return false
    isImporting.value = true
    try {
      importResults.value = await bulkImportService.importData(
        organizationId, await prepareUsersFile(usersFile.value, nameSplitPlan.value), options())
    } catch (err: unknown) {
      importResults.value = importResponseFromError(err, t('bulkImport.importError'))
    } finally {
      isImporting.value = false
    }
    return importResults.value.errors.length === 0
  }

  function reset() {
    usersFile.value = null
    targetGroupId.value = ''
    verifyEmails.value = true
    nameSplitPlan.value = emptyNameSplitPlan()
    isValidating.value = false
    isImporting.value = false
    validationResults.value = null
    importResults.value = null
  }

  return {
    usersFile,
    targetGroupId,
    verifyEmails,
    nameSplitPlan,
    isValidating,
    isImporting,
    validationResults,
    importResults,
    setUsersFile,
    setNameSplitPlan,
    validateImport,
    performImport,
    reset
  }
})
