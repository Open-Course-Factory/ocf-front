<!-- The footer of a long list (#449): the range, Précédent, "Page x sur y",
     Suivant, and the page size. Entity.vue pages through the server, EntityTable
     through its own rows; both draw this footer. -->
<template>
  <div class="labinux-table-footer" :data-testid="`${testid}-pagination`">
    <span class="labinux-table-range">{{ range }}</span>
    <div class="labinux-table-pager">
      <button
        type="button"
        class="labinux-btn is-small"
        :aria-label="t('tablePager.previousPage')"
        :disabled="page <= 1 || disabled"
        :data-testid="`${testid}-page-previous`"
        @click="emit('previous')"
      >
        <ChevronLeft class="labinux-table-pager-phone" :size="18" aria-hidden="true" />
        <span class="labinux-table-pager-label">{{ t('tablePager.previous') }}</span>
      </button>
      <span class="labinux-table-pager-label" :data-testid="`${testid}-page-indicator`">
        {{ t('tablePager.pageOf', { page, pages }) }}
      </span>
      <button
        type="button"
        class="labinux-btn is-small"
        :aria-label="t('tablePager.nextPage')"
        :disabled="page >= pages || disabled"
        :data-testid="`${testid}-page-next`"
        @click="emit('next')"
      >
        <span class="labinux-table-pager-label">{{ t('tablePager.next') }}</span>
        <ChevronRight class="labinux-table-pager-phone" :size="18" aria-hidden="true" />
      </button>
    </div>
    <label class="labinux-table-size labinux-table-pager-label">
      {{ t('tablePager.perPage') }}
      <select
        :value="pageSize"
        :disabled="disabled"
        :data-testid="`${testid}-page-size`"
        @change="emit('update:pageSize', Number(($event.target as HTMLSelectElement).value))"
      >
        <option v-for="size in sizes" :key="size" :value="size">{{ size }}</option>
      </select>
    </label>
  </div>
</template>

<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { useTranslations } from '../../composables/useTranslations'

withDefaults(defineProps<{
  /** "Comptes 1 à 50 sur 1 248": each list names what it counts. */
  range: string
  /** The page shown, from 1. */
  page: number
  pages: number
  pageSize: number
  sizes?: number[]
  /** While a page loads. */
  disabled?: boolean
  /** Prefix of the test ids: `<testid>-pagination`, `<testid>-page-next`… */
  testid: string
}>(), { sizes: () => [10, 20, 50, 100], disabled: false })

const emit = defineEmits<{ previous: []; next: []; 'update:pageSize': [size: number] }>()

const { t } = useTranslations({
  en: {
    tablePager: {
      previous: 'Previous', next: 'Next', previousPage: 'Previous page', nextPage: 'Next page',
      pageOf: 'Page {page} of {pages}', perPage: 'Per page'
    }
  },
  fr: {
    tablePager: {
      previous: 'Précédent', next: 'Suivant', previousPage: 'Page précédente', nextPage: 'Page suivante',
      pageOf: 'Page {page} sur {pages}', perPage: 'Par page'
    }
  }
})
</script>

<style scoped>
.labinux-table-pager-phone {
  display: none;
}

/* On a phone the pager shrinks to its icons. */
@media (max-width: 640px) {
  .labinux-table-pager-label {
    display: none;
  }

  .labinux-table-pager-phone {
    display: block;
  }

  .labinux-table-pager .labinux-btn {
    width: 44px;
    min-height: 44px;
    padding: 0;
  }
}
</style>
