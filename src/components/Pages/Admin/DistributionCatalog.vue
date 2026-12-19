<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<!-- The Réglages layout (board 460): the distributions the launcher offers,
     one table, one "Enregistrer" with its reserved status line. -->
<template>
  <PageFrame>
    <PageHeader :title="t('distributionCatalog.title')" :intro="t('distributionCatalog.description')" />

    <p v-if="loading" class="labinux-catalog-muted">{{ t('distributionCatalog.loading') }}</p>

    <div v-else-if="loadError" class="labinux-catalog-error" role="alert">
      <TriangleAlert :size="18" aria-hidden="true" />
      <span><strong>{{ loadError }}</strong> {{ t('distributionCatalog.loadHint') }}</span>
      <button type="button" class="labinux-btn is-small" @click="load">{{ t('distributionCatalog.retry') }}</button>
    </div>

    <section v-else class="labinux-panel">
      <p v-if="entries.length === 0" class="labinux-catalog-muted">{{ t('distributionCatalog.empty') }}</p>
      <div v-else class="labinux-table-scroll">
        <table class="labinux-panel-table labinux-catalog-table" data-test="distribution-list">
          <thead>
            <tr>
              <th scope="col"><span class="ocf-sr-only">{{ t('distributionCatalog.offerColumn') }}</span></th>
              <th scope="col">{{ t('distributionCatalog.distribution') }}</th>
              <th scope="col">{{ t('distributionCatalog.minSize') }}</th>
              <th scope="col">{{ t('distributionCatalog.inLauncher') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in entries" :key="entry.name">
              <td class="labinux-catalog-check">
                <input
                  :id="`offer-${entry.name}`"
                  type="checkbox"
                  :checked="entry.offered"
                  :disabled="saving"
                  :aria-label="t('distributionCatalog.offer', { name: entry.name })"
                  :data-test="`offer-${entry.name}`"
                  @change="setOffered(entry, ($event.target as HTMLInputElement).checked)"
                />
              </td>
              <td>
                <label :for="`offer-${entry.name}`" class="labinux-catalog-name">{{ entry.name }}</label>
                <span v-if="entry.description" class="labinux-catalog-desc">{{ entry.description }}</span>
              </td>
              <td>{{ entry.min_size_key ? entry.min_size_key.toUpperCase() : '—' }}</td>
              <td>
                <StateLabel :tone="entry.offered ? 'success' : 'muted'" :data-testid="`launcher-state-${entry.name}`">
                  {{ entry.offered ? t('distributionCatalog.offered') : t('distributionCatalog.hidden') }}
                </StateLabel>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="labinux-catalog-note">
        <Info :size="18" aria-hidden="true" />
        <span>{{ t('distributionCatalog.launchNote') }}</span>
      </p>
      <p class="labinux-catalog-muted">{{ t('distributionCatalog.minSizeHint') }}</p>

      <p v-if="saveError" class="labinux-catalog-error" role="alert" data-test="save-error">
        <TriangleAlert :size="18" aria-hidden="true" />
        <span>{{ saveError }}</span>
      </p>
      <SaveRow :saving="saving" :disabled="!dirty" :saved="savedRecently ? t('distributionCatalog.saved') : ''" @save="save" />
    </section>
  </PageFrame>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { Info, TriangleAlert } from 'lucide-vue-next'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'
import StateLabel from '../../Common/StateLabel.vue'
import SaveRow from '../../Common/SaveRow.vue'
import { useTranslations } from '../../../composables/useTranslations'

interface CatalogEntry {
  name: string
  description?: string
  os_type?: string
  min_size_key?: string
  offered: boolean
}

const { t } = useTranslations({
  en: {
    distributionCatalog: {
      title: 'Distributions',
      description: 'Choose the systems offered when someone starts a machine.',
      loading: 'Loading the distributions…',
      empty: 'The terminal backend sends no distribution.',
      retry: 'Try again',
      loadHint: 'The terminal backend does not answer.',
      offerColumn: 'Offered',
      offer: 'Offer {name}',
      distribution: 'Distribution',
      minSize: 'Smallest size',
      inLauncher: 'In the launcher',
      offered: 'Offered',
      hidden: 'Hidden',
      minSizeHint: 'The smallest size is the smallest machine that runs the distribution. A plan that does not allow that size cannot start it.',
      launchNote: 'A hidden distribution stays available to labs that ask for it by name. Hiding it removes it from the launcher, without uninstalling it.',
      saved: 'Saved.',
      loadFailed: 'The distributions could not be loaded.',
      saveFailed: 'The choice could not be saved.'
    }
  },
  fr: {
    distributionCatalog: {
      title: 'Distributions',
      description: 'Choisissez les systèmes proposés quand quelqu\'un démarre une machine.',
      loading: 'Chargement des distributions…',
      empty: 'Le backend de terminaux ne renvoie aucune distribution.',
      retry: 'Réessayer',
      loadHint: 'Le backend de terminaux ne répond pas.',
      offerColumn: 'Proposée',
      offer: 'Proposer {name}',
      distribution: 'Distribution',
      minSize: 'Taille minimale',
      inLauncher: 'Dans le lanceur',
      offered: 'Proposée',
      hidden: 'Masquée',
      minSizeHint: 'La taille minimale est la plus petite machine qui fait tourner la distribution. Un plan qui n\'autorise pas cette taille ne peut pas la démarrer.',
      launchNote: 'Une distribution masquée reste disponible pour les labs qui la demandent par son nom. La masquer la retire du lanceur, sans la désinstaller.',
      saved: 'Enregistré.',
      loadFailed: 'Impossible de charger les distributions.',
      saveFailed: 'Impossible d\'enregistrer ce choix.'
    }
  }
})

const ENDPOINT = '/terminals/admin/distribution-catalog'

const entries = ref<CatalogEntry[]>([])
const savedState = ref<Record<string, boolean>>({})
const loading = ref(false)
const saving = ref(false)
const loadError = ref('')
const saveError = ref('')
const savedRecently = ref(false)

/** Nothing to save until a box actually differs from what the server holds. */
const dirty = computed(() =>
  entries.value.some(e => savedState.value[e.name] !== e.offered)
)

function snapshot(list: CatalogEntry[]) {
  entries.value = list
  savedState.value = Object.fromEntries(list.map(e => [e.name, e.offered]))
}

function setOffered(entry: CatalogEntry, offered: boolean) {
  entry.offered = offered
  savedRecently.value = false
  saveError.value = ''
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const response = await axios.get<CatalogEntry[]>(ENDPOINT)
    snapshot(response.data ?? [])
  } catch (error: any) {
    loadError.value = error?.response?.data?.error_message || t('distributionCatalog.loadFailed')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  saveError.value = ''
  try {
    // Send the whole withheld set, not a delta: what the boxes say is what is
    // stored, so the screen and the setting cannot drift apart.
    const withheld = entries.value.filter(e => !e.offered).map(e => e.name)
    const response = await axios.put<CatalogEntry[]>(ENDPOINT, { withheld })
    // Render what came back rather than what we sent.
    snapshot(response.data ?? [])
    savedRecently.value = true
  } catch (error: any) {
    saveError.value = error?.response?.data?.error_message || t('distributionCatalog.saveFailed')
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.labinux-catalog-table {
  min-width: 640px;
}

.labinux-catalog-check {
  width: 44px;
}

.labinux-catalog-check input {
  width: 18px;
  height: 18px;
  margin: 2px 0 0;
  accent-color: var(--color-primary);
}

.labinux-catalog-name {
  display: block;
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.labinux-catalog-desc {
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.labinux-catalog-muted {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-catalog-note,
.labinux-catalog-error {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  margin: 0;
  padding: 12px 14px;
  border-radius: var(--border-radius-lg);
  font-size: var(--font-size-control);
}

.labinux-catalog-note {
  border: var(--border-width-thin) solid var(--color-primary-border, var(--color-border-light));
  background: var(--color-primary-bg);
  color: var(--color-text-primary);
}

.labinux-catalog-error {
  flex-wrap: wrap;
  align-items: center;
  border: var(--border-width-thin) solid var(--color-danger-border);
  background: var(--color-danger-bg);
  color: var(--color-danger-text);
}
</style>
