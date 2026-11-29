<template>
  <div class="layout-root" :class="{ 'layout-lab': isLabPage }">
    <ImpersonationBanner />
    <div class="wrapper">
    <!-- A lab page has no app bar: the rail carries the brand, the lab's own
         top bar carries the account (Menus/AccountMenu). -->
    <router-link v-if="isLabPage" to="/" class="ocf-rail-brand" :aria-label="t('layout.home')"><InstanceBrand variant="mark" /></router-link>
    <AdminNavMenu
      v-if="isInAdmin"
      class="main-nav-menu"
      :class="{ collapsed: isMenuCollapsed }"
      :isMenuCollapsed="isMenuCollapsed"
    />
    <PreferencesNavMenu
      v-else-if="isInSettings"
      class="main-nav-menu"
      :class="{ collapsed: isMenuCollapsed }"
      :isMenuCollapsed="isMenuCollapsed"
    />
    <MainNavMenu
      v-else
      class="main-nav-menu"
      :class="{ collapsed: isMenuCollapsed, 'ocf-rail': isLabPage || isMenuCollapsed }"
      :isMenuCollapsed="isMenuCollapsed || isLabPage"
    />
    <div class="inner-wrapper" :class="{ 'menu-collapsed': isMenuCollapsed }">
      <TopMenu
        v-if="!isLabPage"
        @toggle-menu="toggleMenu"
      />
      <div class="content-area">
        <EmailVerificationBanner />
        <router-view :key="route.fullPath" />
      </div>
    </div>
    <!-- Not on a lab page: it covered the panel's footer, which the boards
         keep clear. -->
    <FeedbackButton v-if="!isLabPage" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AdminNavMenu from './Menus/AdminNavMenu.vue'
import MainNavMenu from './Menus/MainNavMenu.vue'
import PreferencesNavMenu from './Menus/PreferencesNavMenu.vue'
import TopMenu from './Menus/TopMenu.vue'
import ImpersonationBanner from './UI/ImpersonationBanner.vue'
import FeedbackButton from './Feedback/FeedbackButton.vue'
import EmailVerificationBanner from './Auth/EmailVerificationBanner.vue'
import { useUserSettingsStore } from '../stores/userSettings'
import { useLocale } from '../composables/useLocale'
import { useTheme } from '../composables/useTheme'
import { useTranslations } from '../composables/useTranslations'
import InstanceBrand from './Common/InstanceBrand.vue'

const route = useRoute()
const isMenuCollapsed = ref(false);
const settingsStore = useUserSettingsStore()
const { setLocale } = useLocale()
const { setTheme } = useTheme()

const { t } = useTranslations({
  en: { layout: { home: 'Home' } },
  fr: { layout: { home: 'Accueil' } }
})

// A lab page (a run's terminal): the rail and the lab's own top bar, as the
// design boards draw it, instead of the app bar and the full menu.
const isLabPage = computed(() => route.meta.labPage === true)

// Check if we're in a settings route
const isInSettings = computed(() => route.meta.isSettings === true)

// Check if we're in an admin route
const isInAdmin = computed(() =>
  route.path.startsWith('/admin') || route.path.startsWith('/debug')
)

// Watch for route changes with collapseNav meta
watch(() => route.meta.collapseNav, (shouldCollapse) => {
  if (shouldCollapse === true) {
    isMenuCollapsed.value = true
  }
}, { immediate: true })

function toggleMenu() {
  isMenuCollapsed.value = !isMenuCollapsed.value;
}

// Load and apply user settings when component mounts
async function loadAndApplySettings() {
  try {
    const settings = await settingsStore.loadSettings()

    // Apply language if set
    if (settings.preferred_language) {
      setLocale(settings.preferred_language)
    }

    // Apply theme if set
    if (settings.theme) {
      setTheme(settings.theme as 'light' | 'dark' | 'auto')
    }
  } catch (error) {
    console.error('Error loading user settings:', error)
    // Don't show error toast on app load, just log it
  }
}

onMounted(() => {
  loadAndApplySettings()
})

function handleResize() {
  // Don't auto-expand menu on large screens if route has collapseNav meta
  if (window.innerWidth <= 768 && !isMenuCollapsed.value) {
    isMenuCollapsed.value = true;
  } else if (window.innerWidth > 768 && isMenuCollapsed.value && !route.meta.collapseNav) {
    isMenuCollapsed.value = false;
  }
}

onMounted(() => {
  window.addEventListener('resize', handleResize);
  handleResize(); // Check the initial screen size
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
});
</script>

<style scoped>
/* Outer flex-column so the impersonation banner sits above the row layout
   without competing for horizontal space with the side nav. */
.layout-root {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.wrapper {
  display: flex;
  flex: 1;
  min-height: 0; /* allow children to shrink within flex column */
}

.main-nav-menu {
  position: fixed;
  /* Sit just below the TopMenu, which itself shifts down by the
     impersonation banner height when active. */
  top: calc(60px + var(--impersonation-banner-height, 0px));
  left: 0;
  height: calc(100vh - 60px - var(--impersonation-banner-height, 0px));
  width: 250px; /* Adjust width as needed */
  overflow-y: auto; /* Allow scrolling within the menu */
  background-color: var(--color-bg-dark);
  z-index: 999; /* Ensure it stays above other content */
  transition: width var(--transition-base) ease;
  -ms-overflow-style: none;  /* Internet Explorer 10+ */
  scrollbar-width: none;  /* Firefox */
}

.main-nav-menu.collapsed {
  width: 60px;
  padding: 10px;
}

.inner-wrapper {
  margin-left: 250px; /* Same width as the MainNavMenu */
  display: flex;
  flex-direction: column;
  width: calc(100% - 250px); /* Adjust width to account for the MainNavMenu */
  animation: fadeIn 0.5s ease-in-out;
  transition: margin-left 0.3s ease, width 0.3s ease;
  overflow-y: auto; /* Allow scrolling within the content area */
  -ms-overflow-style: none;  /* Internet Explorer 10+ */
  scrollbar-width: none;  /* Firefox */
}

.inner-wrapper.menu-collapsed {
  margin-left: 60px; /* Width of the icons */
  width: calc(100% - 60px);
}

.content-area {
  flex-grow: 1;
  padding: 0px var(--spacing-lg);
  background-color: var(--color-bg-secondary);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-sm);
  overflow-y: auto; /* Allow scrolling within the content area */
  -ms-overflow-style: none;  /* Internet Explorer 10+ */
  scrollbar-width: none;  /* Firefox */
  /* Clear the fixed TopMenu, which itself shifts down by the impersonation
     banner height when active. */
  margin-top: calc(60px + var(--impersonation-banner-height, 0px));
}

/* Hide scrollbars for WebKit browsers */
.inner-wrapper::-webkit-scrollbar,
.content-area::-webkit-scrollbar {
  display: none;
}

/* === The rail of the design boards (lab pages, and the folded nav) ===
   64 px wide; the Labinux mark first, in a 40 px chip; then every item exactly
   44 × 44, 8 px radius, centred, 6 px apart, its icon in a 20 px box. */
.ocf-rail-brand {
  position: fixed;
  top: var(--impersonation-banner-height, 0px);
  left: 0;
  z-index: 1000;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--color-bg-primary);
  border-right: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-rail-brand :deep(.instance-brand) {
  width: 40px;
  height: 40px;
  overflow: hidden;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-logo-chip);
}

/* Folded on any page, the nav is the same rail: a surface, quiet items. */
.main-nav-menu.ocf-rail {
  padding: 10px 0;
  background: var(--color-bg-primary);
  border-right: var(--border-width-thin) solid var(--color-border-light);
}

.layout-lab .main-nav-menu {
  top: calc(64px + var(--impersonation-banner-height, 0px));
  height: calc(100vh - 64px - var(--impersonation-banner-height, 0px));
  width: 64px;
  padding: 0 0 14px;
  background: var(--color-bg-primary);
  border-right: var(--border-width-thin) solid var(--color-border-light);
}

.layout-lab .inner-wrapper,
.layout-lab .inner-wrapper.menu-collapsed {
  margin-left: 64px;
  width: calc(100% - 64px);
}

.layout-lab .content-area {
  margin-top: var(--impersonation-banner-height, 0px);
  padding: 0;
  border-radius: 0;
  box-shadow: none;
}

.ocf-rail :deep(.main-menu),
.ocf-rail :deep(.menu-nav) {
  padding: 0;
  background: transparent;
}

.ocf-rail :deep(ul) {
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-rail :deep(.nav-category),
.ocf-rail :deep(.my-classes-entry),
.ocf-rail :deep(.admin-direct-link) {
  margin: 0 0 6px;
  display: flex;
  justify-content: center;
}

.ocf-rail :deep(.category-header),
.ocf-rail :deep(.my-classes-header),
.ocf-rail :deep(.admin-link),
.ocf-rail :deep(.menu-bottom-toggle) {
  position: relative;
  box-sizing: border-box;
  width: 44px;
  height: 44px;
  min-height: 44px;
  margin: 0 auto;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: var(--border-radius-lg);
  background: transparent;
  box-shadow: none;
  color: var(--color-text-muted);
  transform: none;
}

.ocf-rail :deep(.category-header:hover),
.ocf-rail :deep(.my-classes-header:hover),
.ocf-rail :deep(.admin-link:hover),
.ocf-rail :deep(.menu-bottom-toggle:hover) {
  transform: none;
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.ocf-rail :deep(.category-header.has-active-item),
.ocf-rail :deep(.my-classes-header.is-section-active) {
  border: 0;
  background: var(--color-primary-bg);
  color: var(--color-link);
}

/* Only the icon, in its 20 px box; the labels and chevrons have no room. */
.ocf-rail :deep(.category-header > i:first-child),
.ocf-rail :deep(.nav-lucide) {
  width: 20px;
  height: 20px;
  margin: 0;
  font-size: 18px;
  line-height: 20px;
  text-align: center;
}

.ocf-rail :deep(.menu-text),
.ocf-rail :deep(.chevron-icon),
.ocf-rail :deep(.menu-bottom-toggle-label) {
  display: none;
}

.ocf-rail :deep(.menu-bottom) {
  padding-top: 6px;
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-rail :deep(.menu-bottom-toggle) {
  margin-bottom: 6px;
}

/* The administration item: a quiet item like the others, its admin nature
   said by the AdminBadge's dashed mark on its corner. */
.ocf-rail :deep(.admin-link::after) {
  content: '';
  position: absolute;
  top: 3px;
  right: 3px;
  width: 10px;
  height: 10px;
  border: 1px dashed var(--color-secondary);
  border-radius: var(--border-radius-sm);
  opacity: 0.75;
}

/* The folded rail's popup list, in the boards' vocabulary: a surface card,
   12 px radius, the xs shadow, 40 px text rows. */
.ocf-rail.collapsed :deep(.category-items) {
  min-width: 220px;
  padding: 6px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
  color: var(--color-text-secondary);
}

.ocf-rail.collapsed :deep(.nav-menu-item-wrapper) {
  margin: 0 0 2px;
}

.ocf-rail.collapsed :deep(.nav-menu-item) {
  min-height: 40px;
  padding: 0 12px;
  justify-content: flex-start;
  border-left: 0;
  border-radius: var(--border-radius-lg);
  color: var(--color-text-secondary);
  font-size: var(--font-size-control);
}

.ocf-rail.collapsed :deep(.nav-menu-item:hover) {
  background: var(--color-bg-tertiary);
  color: var(--color-text-primary);
}

.ocf-rail.collapsed :deep(.nav-menu-item.router-link-active),
.ocf-rail.collapsed :deep(.nav-menu-item.router-link-exact-active) {
  border-left: 0;
  background: var(--color-primary-bg) !important;
  color: var(--color-link) !important;
}

/* The row is its label: no icon font, no tooltip repeating it. */
.ocf-rail.collapsed :deep(.nav-menu-item > i),
.ocf-rail.collapsed :deep(.nav-menu-item:hover::after) {
  display: none;
}

.ocf-rail.collapsed :deep(.category-items .menu-text) {
  display: inline;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
</style>