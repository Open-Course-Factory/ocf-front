/**
 * Importer un fichier (board 457, Members "import"): the import is a dialog of
 * Membres now. Labinux checks the file first (a dry run) and says what the
 * import will do; it imports nothing while a line is wrong, as ocf-core refuses
 * the whole file then. Afterwards the generated passwords can be downloaded:
 * Labinux cannot show them again.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'

const validateImport = vi.fn()
const importData = vi.fn()
vi.mock('../../src/services/domain/bulkImport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/services/domain/bulkImport')>()),
  bulkImportService: {
    validateImport: (...a: unknown[]) => validateImport(...a),
    importData: (...a: unknown[]) => importData(...a),
  }
}))
vi.mock('../../src/utils/csvNameSplit', () => ({
  emptyNameSplitPlan: () => ({ overrides: {} }),
  prepareUsersFile: async (file: File) => file,
}))
const downloadCsv = vi.fn()
vi.mock('../../src/utils/download', () => ({ downloadCsv: (...a: unknown[]) => downloadCsv(...a) }))

import ImportMembersDialog from '../../src/components/Organizations/ImportMembersDialog.vue'

const summary = (s: Record<string, number>) => ({
  users_created: 0, users_updated: 0, users_skipped: 0, groups_created: 0, groups_updated: 0, groups_skipped: 0,
  memberships_created: 0, memberships_skipped: 0, total_processed: 0, processing_time: '1s', ...s,
})
const CLASSES = [{ id: 'c1', name: 'b3a', display_name: 'Linux B3 › Groupe A' }]

function mountDialog() {
  setActivePinia(createPinia())
  const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
  return mount(ImportMembersDialog, { props: { visible: true, organizationId: 'org-1', classes: CLASSES }, global: { plugins: [i18n] }, attachTo: document.body })
}
const inDialog = (selector: string) => document.body.querySelector(selector) as HTMLElement

async function chooseFile() {
  const input = inDialog('[data-testid="import-file"]') as HTMLInputElement
  Object.defineProperty(input, 'files', { value: [new File(['email,name'], 'linux-b3-groupe-a.csv', { type: 'text/csv' })] })
  input.dispatchEvent(new Event('change'))
  await flushPromises()
}

describe('the import dialog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    validateImport.mockResolvedValue({ success: true, dry_run: true, summary: summary({ users_created: 16, users_skipped: 1, memberships_created: 17 }), errors: [], warnings: [] })
    importData.mockResolvedValue({ success: true, dry_run: false, summary: summary({ users_created: 16 }), errors: [], warnings: [], credentials: [{ email: 'a@example.com', password: 'x', name: 'A' }] })
  })
  afterEach(() => { document.body.innerHTML = '' })

  it('checks the file and says what the import will do', async () => {
    mountDialog()
    await chooseFile()

    expect(validateImport).toHaveBeenCalled()
    const report = inDialog('[data-testid="import-report"]').textContent
    expect(report).toContain('Le fichier contient 17 lignes.')
    expect(report).toContain("L'import va créer 16 comptes.")
    expect(inDialog('[data-testid="import-confirm"]').textContent).toContain('Importer 17 personnes')
  })

  it('names each wrong line and imports nothing until the file is fixed', async () => {
    validateImport.mockResolvedValue({ success: false, dry_run: true, summary: summary({}), errors: [{ row: 7, file: 'users', message: 'invalid email', code: 'X' }], warnings: [] })
    mountDialog()
    await chooseFile()

    expect(inDialog('[data-testid="import-report"]').textContent).toContain('Ligne 7 : invalid email')
    expect((inDialog('[data-testid="import-confirm"]') as HTMLButtonElement).disabled).toBe(true)
  })

  it('adds the people to the class chosen', async () => {
    mountDialog()
    const select = inDialog('#import-class') as HTMLSelectElement
    select.value = 'c1'
    select.dispatchEvent(new Event('change'))
    await chooseFile()
    inDialog('[data-testid="import-confirm"]').click()
    await flushPromises()

    expect(importData).toHaveBeenCalledWith('org-1', expect.any(File), expect.objectContaining({ targetGroup: 'c1' }))
  })

  it('offers the generated passwords once the import is done', async () => {
    const w = mountDialog()
    await chooseFile()
    inDialog('[data-testid="import-confirm"]').click()
    await flushPromises()

    expect(w.emitted('imported')).toHaveLength(1)
    // Escape no longer closes it: the passwords would be lost.
    inDialog('.base-modal-container').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
    expect(w.emitted('close')).toBeUndefined()
    inDialog('[data-testid="import-credentials"]').click()
    expect(downloadCsv).toHaveBeenCalledWith(expect.stringContaining('"A","a@example.com","x"'), expect.stringMatching(/\.csv$/))
  })

  // On a class's page (decision 9) the class is given: no choice to make.
  it("imports into the class it is opened from, and says the people join it and the organisation", async () => {
    setActivePinia(createPinia())
    const i18n = createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })
    mount(ImportMembersDialog, { props: { visible: true, organizationId: 'org-1', targetClass: { id: 'b3a', display_name: 'Groupe A' } }, global: { plugins: [i18n] }, attachTo: document.body })
    await flushPromises()

    expect(inDialog('#import-class')).toBeNull()
    expect(document.body.textContent).toContain("Les personnes du fichier rejoignent Groupe A et l'organisation.")
    await chooseFile()
    expect(validateImport).toHaveBeenCalledWith('org-1', expect.any(File), expect.objectContaining({ targetGroup: 'b3a' }))
  })
})
