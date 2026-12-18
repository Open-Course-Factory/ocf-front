<!-- An organisation's menu (board 457, decision 1): it takes the side menu's place
     on every page of the organisation, as the account's does, and lists only the
     pages the person's role can use (useOrganizationSpace). -->
<template>
  <NavMenuShell
    :isMenuCollapsed="isMenuCollapsed"
    :headerTitle="t('organizationNav.back')"
    :showHeader="true"
    :title="organization ? organizationName(organization) : ''"
    @back="router.push('/organizations')"
  >
    <ul>
      <NavMenuItem
        v-for="page in pages"
        :key="page"
        :to="pagePath(page)"
        :label="t(`organizationNav.items.${page}`)"
        :icon="ICONS[page]"
        :tooltip="isMenuCollapsed ? t(`organizationNav.items.${page}`) : ''"
      />
    </ul>
  </NavMenuShell>
</template>

<script setup lang="ts">
import { BookOpenCheck, FlaskConical, Gauge, GraduationCap, LayoutDashboard, SlidersHorizontal, Users } from 'lucide-vue-next'
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import NavMenuShell from './NavMenuShell.vue'
import NavMenuItem from './NavMenuItem.vue'
import { useTranslations } from '../../composables/useTranslations'
import { useOrganizationSpace } from '../../composables/useOrganizationSpace'
import { ORGANIZATION_PAGE_ROUTES, type OrganizationPage } from '../../router/organizationPages'
import { organizationName } from '../../utils/organizationName'

defineProps<{ isMenuCollapsed?: boolean }>()

const { t } = useTranslations({
  en: {
    organizationNav: {
      back: 'Your organisations',
      items: {
        overview: 'Overview',
        members: 'Members',
        classes: 'Classes',
        labs: 'Labs',
        proofs: 'Training records',
        plan: 'Plan and usage',
        settings: 'Settings'
      }
    }
  },
  fr: {
    organizationNav: {
      back: 'Vos organisations',
      items: {
        overview: "Vue d'ensemble",
        members: 'Membres',
        classes: 'Classes',
        labs: 'Labs',
        proofs: 'Preuves de formation',
        plan: 'Plan et usage',
        settings: 'Réglages'
      }
    }
  }
})

const ICONS: Record<OrganizationPage, typeof Users> = {
  overview: LayoutDashboard,
  members: Users,
  classes: GraduationCap,
  labs: FlaskConical,
  proofs: BookOpenCheck,
  plan: Gauge,
  settings: SlidersHorizontal,
}

const router = useRouter()
const { organizationId, organization, pages, load } = useOrganizationSpace()

const pagePath = (page: OrganizationPage) =>
  ['/organizations', organizationId.value, ORGANIZATION_PAGE_ROUTES[page].path].filter(Boolean).join('/')

// The menu stays mounted from one organisation to the next.
watch(organizationId, () => load(), { immediate: true })
</script>
