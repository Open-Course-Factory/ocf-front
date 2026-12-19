<!-- The platform identity, in the Réglages layout (board 460): the form beside
     a live preview, one "Enregistrer" with its reserved status line. -->
<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { TriangleAlert } from 'lucide-vue-next'
import { brandingLogoUrl, defaultBranding, useBrandingStore } from '../../../stores/branding'
import { useTranslations } from '../../../composables/useTranslations'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import SaveRow from '../../Common/SaveRow.vue'

const store = useBrandingStore()
const draft = reactive({ name: '', primary_color: '', secondary_color: '' })
const logoDraft = ref<string | undefined>(undefined)
const logoFileName = ref('')
const previewLogo = computed(() => logoDraft.value ?? brandingLogoUrl(store.branding))
const loading = ref(true)
const saving = ref(false)
const failedLoad = ref(false)
const refusal = ref('')
const imageError = ref('')
const saved = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)
const { t } = useTranslations({
  fr: { branding: {
    title: 'Identité de la plateforme',
    description: 'Ces réglages valent pour toute la plateforme. Le thème clair ou sombre reste le choix de chacun.',
    name: 'Nom affiché', logo: 'Logo', currentLogo: 'Logo actuel', noLogo: 'Aucun logo',
    choose: 'Choisir une image', remove: 'Retirer le logo',
    limits: 'PNG ou JPEG, 256 Kio au plus, 2 048 pixels au plus de côté et 2 millions de pixels au total.',
    colors: 'Couleurs', primary: 'Couleur principale', secondary: 'Couleur secondaire',
    colorsHint: 'Chaque couleur doit garder un contraste d\'au moins 3:1 avec le texte blanc des boutons et avec les fonds clair et sombre. Labinux le vérifie à l\'enregistrement.',
    preview: 'Aperçu', previewPrimary: 'Démarrer le lab', previewSecondary: 'Plus tard',
    reset: 'Rétablir les valeurs par défaut',
    saved: 'Identité enregistrée. Les autres navigateurs la chargeront à leur prochaine ouverture.',
    loadError: 'Impossible de charger l\'identité.', loadErrorHint: 'Rechargez la page avant de modifier les réglages.',
    refused: 'Labinux refuse ces réglages.', refusedHint: 'Vérifiez le nom, le contraste des couleurs et les dimensions du logo.',
    imageError: 'Choisissez une image PNG ou JPEG de 256 Kio au plus.'
  } },
  en: { branding: {
    title: 'Platform identity',
    description: 'These settings apply to the whole platform. The light or dark theme stays each person\'s choice.',
    name: 'Display name', logo: 'Logo', currentLogo: 'Current logo', noLogo: 'No logo',
    choose: 'Choose an image', remove: 'Remove the logo',
    limits: 'PNG or JPEG, 256 KiB at most, 2,048 pixels at most per side and 2 million pixels in total.',
    colors: 'Colours', primary: 'Main colour', secondary: 'Secondary colour',
    colorsHint: 'Each colour must keep a contrast of at least 3:1 with the white text of buttons and with the light and dark backgrounds. Labinux checks it when you save.',
    preview: 'Preview', previewPrimary: 'Start the lab', previewSecondary: 'Later',
    reset: 'Restore the defaults',
    saved: 'Identity saved. Other browsers will load it the next time they open.',
    loadError: 'The identity could not be loaded.', loadErrorHint: 'Reload the page before changing the settings.',
    refused: 'Labinux refuses these settings.', refusedHint: 'Check the name, the colour contrast and the logo dimensions.',
    imageError: 'Choose a PNG or JPEG image of 256 KiB at most.'
  } }
})

function resetDraftToSaved() {
  Object.assign(draft, { name: store.branding.name, primary_color: store.branding.primary_color, secondary_color: store.branding.secondary_color })
  logoDraft.value = undefined
  logoFileName.value = ''
}

onMounted(async () => {
  try { await store.load(); resetDraftToSaved() }
  catch { failedLoad.value = true }
  finally { loading.value = false }
})

function selectLogo(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  saved.value = false
  if (!file) return
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 256 * 1024) {
    imageError.value = t('branding.imageError'); input.value = ''; return
  }
  const reader = new FileReader()
  reader.onload = () => { logoDraft.value = String(reader.result); logoFileName.value = file.name; imageError.value = '' }
  reader.onerror = () => { imageError.value = t('branding.imageError') }
  reader.readAsDataURL(file)
}

function removeLogo() { logoDraft.value = ''; logoFileName.value = ''; saved.value = false }

/** Fills the form with the defaults; nothing is sent until "Enregistrer". */
function reset() {
  Object.assign(draft, { name: defaultBranding.name, primary_color: defaultBranding.primary_color, secondary_color: defaultBranding.secondary_color })
  removeLogo()
  if (fileInput.value) fileInput.value.value = ''
}

async function save() {
  saving.value = true; refusal.value = ''; saved.value = false
  try { await store.save({ ...draft, logo: logoDraft.value }); resetDraftToSaved(); saved.value = true }
  catch (err: any) { refusal.value = err?.response?.data?.error_message || t('branding.refusedHint') }
  finally { saving.value = false }
}
</script>

<template>
  <PageFrame>
    <PageHeader :title="t('branding.title')" :intro="t('branding.description')" />

    <p v-if="failedLoad" class="labinux-branding-notice" role="alert" data-testid="branding-load-error">
      <TriangleAlert :size="18" aria-hidden="true" />
      <span><strong>{{ t('branding.loadError') }}</strong> {{ t('branding.loadErrorHint') }}</span>
    </p>

    <section class="labinux-panel">
      <form class="labinux-branding" @submit.prevent="save">
        <fieldset class="labinux-branding-form" :disabled="loading || saving || failedLoad">
          <div class="labinux-field">
            <label for="brand-name" class="labinux-field-label">{{ t('branding.name') }}</label>
            <input id="brand-name" v-model="draft.name" class="labinux-input labinux-branding-name" required maxlength="80" />
          </div>

          <div class="labinux-field">
            <span class="labinux-field-label">{{ t('branding.logo') }}</span>
            <div class="labinux-branding-logo">
              <img v-if="previewLogo" :src="previewLogo" alt="" />
              <span class="labinux-branding-logo-name">{{ logoFileName || (previewLogo ? t('branding.currentLogo') : t('branding.noLogo')) }}</span>
              <label for="brand-logo" class="labinux-btn is-small labinux-branding-choose">{{ t('branding.choose') }}</label>
              <input id="brand-logo" ref="fileInput" type="file" class="ocf-sr-only" accept="image/png,image/jpeg" aria-describedby="logo-limits" @change="selectLogo" />
              <button v-if="previewLogo" type="button" class="labinux-btn is-small is-destructive" @click="removeLogo">{{ t('branding.remove') }}</button>
            </div>
            <span id="logo-limits" class="labinux-field-help">{{ imageError || t('branding.limits') }}</span>
          </div>

          <fieldset class="labinux-branding-colors">
            <legend class="labinux-field-label">{{ t('branding.colors') }}</legend>
            <div class="labinux-branding-color-row">
              <label v-for="key in (['primary', 'secondary'] as const)" :key="key" :for="`brand-${key}`" class="labinux-branding-color">
                <input :id="`brand-${key}`" v-model="draft[`${key}_color`]" type="color" aria-describedby="colors-hint" />
                <span>
                  <span class="labinux-branding-color-label">{{ t(`branding.${key}`) }}</span>
                  <code>{{ draft[`${key}_color`] }}</code>
                </span>
              </label>
            </div>
            <span id="colors-hint" class="labinux-field-help">{{ t('branding.colorsHint') }}</span>
          </fieldset>

          <p v-if="refusal" class="labinux-branding-notice" role="alert" data-testid="branding-refused">
            <TriangleAlert :size="18" aria-hidden="true" />
            <span><strong>{{ t('branding.refused') }}</strong> {{ refusal }}</span>
          </p>

          <SaveRow :saving="saving" :disabled="loading || failedLoad" :saved="saved ? t('branding.saved') : ''" @save="save">
            <button type="button" class="labinux-btn is-quiet" @click="reset">{{ t('branding.reset') }}</button>
          </SaveRow>
        </fieldset>

        <section class="labinux-branding-preview" :style="{ borderColor: draft.primary_color }" :aria-label="t('branding.preview')">
          <span class="labinux-branding-preview-label">{{ t('branding.preview') }}</span>
          <div class="labinux-branding-preview-bar">
            <img v-if="previewLogo" :src="previewLogo" alt="" />
            <strong>{{ draft.name }}</strong>
          </div>
          <div class="labinux-branding-preview-buttons">
            <span :style="{ backgroundColor: draft.primary_color }">{{ t('branding.previewPrimary') }}</span>
            <span :style="{ backgroundColor: draft.secondary_color }">{{ t('branding.previewSecondary') }}</span>
          </div>
        </section>
      </form>
    </section>
  </PageFrame>
</template>

<style scoped>
.labinux-branding {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 24px;
  align-items: start;
}

@media (max-width: 960px) {
  .labinux-branding {
    grid-template-columns: minmax(0, 1fr);
  }
}

.labinux-branding-form,
.labinux-branding-colors {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.labinux-branding-colors {
  gap: 10px;
}

.labinux-branding-colors legend {
  padding: 0;
  margin-bottom: 6px;
}

.labinux-branding-name {
  max-width: 420px;
}

.labinux-branding-logo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.labinux-branding-logo img,
.labinux-branding-preview-bar img {
  max-width: 8rem;
  max-height: 2.5rem;
  object-fit: contain;
}

.labinux-branding-logo-name {
  flex: 1 1 auto;
  color: var(--color-text-muted);
}

.labinux-branding-choose {
  cursor: pointer;
}

.labinux-branding-color-row {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}

.labinux-branding-color {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--color-text-primary);
}

.labinux-branding-color input {
  width: 44px;
  height: 44px;
  padding: 2px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
}

.labinux-branding-color-label {
  display: block;
  font-weight: var(--font-weight-semibold);
}

.labinux-branding-color code {
  color: var(--color-text-muted);
}

.labinux-branding-notice {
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

.labinux-branding-preview {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 2px solid;
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-secondary);
}

.labinux-branding-preview-label {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
}

.labinux-branding-preview-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: 1.125rem;
}

.labinux-branding-preview-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

/* The preview buttons show the colours being chosen, on their white text. */
.labinux-branding-preview-buttons span {
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 16px;
  border-radius: var(--border-radius-md);
  color: var(--color-white);
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
}
</style>
