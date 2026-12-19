<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 */
-->

<template>
  <NavMenuShell
    :isMenuCollapsed="isMenuCollapsed"
    :headerTitle="t('admin.title')"
    :showHeader="true"
    @back="goBack"
  >
    <ul :class="{ collapsed: isMenuCollapsed }">
      <NavMenuItem
        to="/admin"
        :label="t('admin.dashboard')"
        :icon="LayoutDashboard"
        :tooltip="isMenuCollapsed ? t('admin.dashboard') : ''"
        @click="handleMenuItemClick"
      />
      <NavCategory
        v-for="category in adminCategories"
        :key="category.key"
        :categoryKey="category.key"
        :label="category.label"
        :icon="category.icon"
        :expanded="expandedCategories[category.key] ?? false"
        :hasActiveItem="isCategoryActive[category.key] ?? false"
        :collapsed="isMenuCollapsed ?? false"
        :popupStyle="isMenuCollapsed && menuPositions[category.key] ? {
          top: menuPositions[category.key].top + 'px',
          left: menuPositions[category.key].left + 'px'
        } : undefined"
        @toggle="toggleCategory"
      >
        <NavMenuItem
          v-for="item in category.items"
          :key="item.route"
          :to="item.route"
          :label="item.label"
          :icon="item.icon"
          :tooltip="isMenuCollapsed ? item.label : ''"
          @click="handleMenuItemClick"
        />
      </NavCategory>
    </ul>
  </NavMenuShell>
</template>

<script setup lang="ts">
import { LayoutDashboard } from 'lucide-vue-next'
import { useRouter } from 'vue-router'
import { useTranslations } from '../../composables/useTranslations'
import { useMenuCategories } from '../../composables/useMenuCategories'
import { useAdminPages } from '../../composables/useAdminPages'
import NavMenuShell from './NavMenuShell.vue'
import NavCategory from './NavCategory.vue'
import NavMenuItem from './NavMenuItem.vue'
import { DEFAULT_LANDING_PAGE } from '../../composables/useLandingPage'

const props = withDefaults(defineProps<{
  isMenuCollapsed?: boolean
}>(), {
  isMenuCollapsed: false
})

const router = useRouter()

const { t } = useTranslations({
  en: { admin: { title: 'Administration', dashboard: 'Dashboard' } },
  fr: { admin: { title: 'Administration', dashboard: 'Tableau de bord' } }
})

// The same list as the dashboard's (#460, decision 3).
const { sections: adminCategories } = useAdminPages()

const {
  expandedCategories,
  menuPositions,
  toggleCategory,
  isCategoryActive,
  handleMenuItemClick
} = useMenuCategories(
  () => adminCategories.value,
  {
    isCollapsed: () => props.isMenuCollapsed,
    menuSelector: '.nav-menu-shell'
  }
)

function goBack() {
  router.push(DEFAULT_LANDING_PAGE)
}
</script>
