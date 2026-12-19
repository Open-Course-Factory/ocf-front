<!-- The boot settings of machines in the learner's browser, in the Réglages
     layout (board 460): two sections, one "Enregistrer" with its reserved
     status line. -->
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import { useTranslations } from '../../../composables/useTranslations'
import { extractErrorMessage } from '../../../utils/formatters'
import { localMachineBootService } from '../../../services/domain/admin/localMachineBootService'
import type { MachineBoot } from '../../../services/domain/scenario/scenarioSessionService'
import { MACHINE_BOOT_FLAGS, useMachineBootFlagLabel, type MachineBootFlag } from '../../../composables/useMachineBootFlags'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import SaveRow from '../../Common/SaveRow.vue'

const { t } = useTranslations({
  en: { unkernel: {
    title: 'unkernel integration',
    description: 'These settings decide how the machines that run in the learner\'s browser boot, when the lab says nothing. Their processor and memory come from the size of the lab.',
    boot: 'Boot',
    loading: 'Loading the settings…',
    kernel: 'Kernel',
    jitHint: 'The machine compiles the code it runs often to WebAssembly, and goes faster.',
    verboseHint: 'The console shows every kernel message.',
    displayHint: 'The machine has a screen for graphical programs.',
    soundHint: 'The machine can play sound.',
    consoleHiddenHint: 'On a desktop only. Learners only have a desktop when the local_machine_desktop feature flag is on.',
    append: 'Kernel command line',
    appendHint: 'Leave it empty to keep the kernel\'s own command line.',
    appendWarning: 'A wrong command line can stop every machine from booting. Only change it if you know what each option does.',
    saved: 'Settings saved. They apply to the machines that boot from now on.',
    loadError: 'The boot settings could not be loaded.',
    loadErrorHint: 'Reload the page before changing them.',
    refused: 'Labinux refuses these settings.',
    saveError: 'Try again in a moment.'
  } },
  fr: { unkernel: {
    title: 'Intégration unkernel',
    description: 'Ces réglages décident du démarrage des machines qui tournent dans le navigateur de l\'apprenant, quand le lab ne dit rien. Le processeur et la mémoire viennent de la taille du lab.',
    boot: 'Démarrage',
    loading: 'Chargement des réglages…',
    kernel: 'Noyau',
    jitHint: 'La machine compile en WebAssembly le code qu\'elle exécute souvent, et va plus vite.',
    verboseHint: 'La console affiche chaque message du noyau.',
    displayHint: 'La machine a un écran pour les programmes graphiques.',
    soundHint: 'La machine peut jouer du son.',
    consoleHiddenHint: 'Seulement sur un bureau. Les apprenants n\'ont un bureau que si le feature flag local_machine_desktop est activé.',
    append: 'Ligne de commande du noyau',
    appendHint: 'Laissez vide pour garder la ligne de commande propre au noyau.',
    appendWarning: 'Une ligne de commande erronée peut empêcher toutes les machines de démarrer. Ne la modifiez que si vous savez ce que fait chaque option.',
    saved: 'Réglages enregistrés. Ils valent pour les machines qui démarrent à partir de maintenant.',
    loadError: 'Impossible de charger les réglages de démarrage.',
    loadErrorHint: 'Rechargez la page avant de les modifier.',
    refused: 'Labinux refuse ces réglages.',
    saveError: 'Réessayez dans un instant.'
  } }
})

const flagLabel = useMachineBootFlagLabel()
const FLAG_HINTS: Record<MachineBootFlag, string> = {
  jit: 'unkernel.jitHint',
  verbose: 'unkernel.verboseHint',
  display: 'unkernel.displayHint',
  sound: 'unkernel.soundHint',
  console_hidden: 'unkernel.consoleHiddenHint'
}

const draft = ref<MachineBoot | null>(null)
const loading = ref(true)
const loadFailed = ref(false)
const saving = ref(false)
const refusal = ref('')
const saved = ref(false)

onMounted(async () => {
  try { draft.value = await localMachineBootService.getDefaults() }
  catch { loadFailed.value = true }
  finally { loading.value = false }
})

async function save() {
  if (!draft.value) return
  saving.value = true
  refusal.value = ''
  saved.value = false
  try {
    draft.value = await localMachineBootService.saveDefaults(draft.value)
    saved.value = true
  } catch (err) {
    refusal.value = extractErrorMessage(err, t('unkernel.saveError'))
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <PageFrame>
    <PageHeader :title="t('unkernel.title')" :intro="t('unkernel.description')" />

    <p v-if="loadFailed" class="labinux-unkernel-notice is-danger" role="alert">
      <TriangleAlert :size="18" aria-hidden="true" />
      <span><strong>{{ t('unkernel.loadError') }}</strong> {{ t('unkernel.loadErrorHint') }}</span>
    </p>

    <form v-if="draft" class="labinux-unkernel" data-testid="unkernel-boot-form" @submit.prevent="save" @input="saved = false">
      <section class="labinux-panel" aria-labelledby="unkernel-boot">
        <h2 id="unkernel-boot" class="labinux-panel-title">{{ t('unkernel.boot') }}</h2>
        <label v-for="flag in MACHINE_BOOT_FLAGS" :key="flag" class="labinux-check">
          <input v-model="draft[flag]" type="checkbox" :disabled="saving" :data-testid="`unkernel-${flag}`" />
          <span>
            <strong>{{ flagLabel(flag) }}</strong>
            <span class="labinux-field-help">{{ t(FLAG_HINTS[flag]) }}</span>
          </span>
        </label>
      </section>

      <section class="labinux-panel" aria-labelledby="unkernel-kernel">
        <h2 id="unkernel-kernel" class="labinux-panel-title">{{ t('unkernel.kernel') }}</h2>
        <div class="labinux-field">
          <label for="unkernel-append" class="labinux-field-label">{{ t('unkernel.append') }}</label>
          <input
            id="unkernel-append"
            v-model.trim="draft.append"
            class="labinux-input labinux-unkernel-append"
            maxlength="512"
            :disabled="saving"
            data-testid="unkernel-append"
            aria-describedby="unkernel-append-hint unkernel-append-warning"
          />
          <span id="unkernel-append-hint" class="labinux-field-help">{{ t('unkernel.appendHint') }}</span>
        </div>
        <p id="unkernel-append-warning" class="labinux-unkernel-notice is-warning">
          <TriangleAlert :size="18" aria-hidden="true" />
          <span>{{ t('unkernel.appendWarning') }}</span>
        </p>
      </section>

      <p v-if="refusal" class="labinux-unkernel-notice is-danger" role="alert">
        <TriangleAlert :size="18" aria-hidden="true" />
        <span><strong>{{ t('unkernel.refused') }}</strong> {{ refusal }}</span>
      </p>
      <SaveRow :saving="saving" :saved="saved ? t('unkernel.saved') : ''" @save="save" />
    </form>
    <p v-else-if="loading" class="labinux-unkernel-loading" role="status">{{ t('unkernel.loading') }}</p>
  </PageFrame>
</template>

<style scoped>
.labinux-unkernel {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.labinux-unkernel-append {
  font-family: var(--font-family-code);
  font-size: var(--font-size-control);
}

.labinux-unkernel-notice {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
}

.labinux-unkernel-notice.is-warning {
  border: var(--border-width-thin) solid var(--color-warning-border);
  background: var(--color-warning-bg);
  color: var(--color-warning-text);
}

.labinux-unkernel-notice.is-danger {
  border: var(--border-width-thin) solid var(--color-danger-border);
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}

.labinux-unkernel-loading {
  margin: 0;
  color: var(--color-text-muted);
}
</style>
