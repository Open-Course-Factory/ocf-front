<!-- The admin dashboard (board 460, Main): an index of the admin menu, the
     same sections and pages in the same order, one sentence per page
     (decision 3). It calls no API. Its sections are #458's .labinux-panel
     (cards-common.css on !800). -->
<template>
  <PageFrame>
    <PageHeader :title="t('adminDashboard.title')" :intro="t('adminDashboard.intro')" />
    <div class="labinux-admin-index">
      <section v-for="section in sections" :key="section.key" class="labinux-panel" :aria-labelledby="`admin-index-${section.key}`">
        <h2 :id="`admin-index-${section.key}`" class="labinux-panel-title">{{ section.label }}</h2>
        <ul>
          <li v-for="page in section.items" :key="page.route" :data-testid="`admin-page-${page.route}`">
            <router-link :to="page.route">{{ page.label }}</router-link>
            <span>{{ page.description }}</span>
          </li>
        </ul>
      </section>
    </div>
  </PageFrame>
</template>

<script setup lang="ts">
import { useTranslations } from '../../../composables/useTranslations'
import { useAdminPages } from '../../../composables/useAdminPages'
import PageFrame from '../../Common/PageFrame.vue'
import PageHeader from '../../Common/PageHeader.vue'

const { t } = useTranslations({
  en: { adminDashboard: { title: 'Administration', intro: 'This page lists every page of the menu, in the same order.' } },
  fr: { adminDashboard: { title: 'Administration', intro: 'Cette page reprend toutes les pages du menu, dans le même ordre.' } }
})

const { sections } = useAdminPages()
</script>

<style scoped>
.labinux-admin-index {
  columns: 3 300px;
  column-gap: 16px;
}

.labinux-admin-index .labinux-panel {
  gap: 6px;
  margin-bottom: 16px;
  padding: 18px 20px 10px;
  break-inside: avoid;
}

.labinux-admin-index ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.labinux-admin-index li {
  padding: 8px 0;
  border-top: var(--border-width-thin) solid var(--color-bg-tertiary);
}

.labinux-admin-index a {
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
}

.labinux-admin-index li span {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
