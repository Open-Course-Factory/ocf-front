<!-- One organisation in "Vos organisations" (board 457, Main): its name, the
     person's role in it, what it holds, and the way in. -->
<template>
  <section class="labinux-panel labinux-org-card" data-testid="org-card">
    <div class="labinux-org-card-head">
      <h2>{{ organizationName(organization) }}</h2>
      <span v-if="role" class="labinux-pill" data-testid="org-card-role">{{ roleLabel(role) }}</span>
      <AdminBadge v-else-if="isAdmin" />
    </div>
    <p class="labinux-org-card-counts" data-testid="org-card-counts">
      {{ t('organizationCard.members', { n: organization.member_count ?? 0 }, organization.member_count ?? 0) }}
      · {{ t('organizationCard.classes', { n: organization.group_count ?? 0 }, organization.group_count ?? 0) }}
    </p>
    <router-link :to="`/organizations/${organization.id}`" class="labinux-btn labinux-org-card-open">{{ t('organizationCard.open') }}</router-link>
  </section>
</template>

<script setup lang="ts">
import AdminBadge from '../Common/AdminBadge.vue'
import { useAdminViewMode } from '../../composables/useAdminViewMode'
import { useOrganizationRoleLabel } from '../../composables/useOrganizationRoleLabel'
import { useTranslations } from '../../composables/useTranslations'
import type { Organization } from '../../types'
import { organizationName } from '../../utils/organizationName'

defineProps<{
  organization: Organization
  /** The person's role in it; none for an administrator who is not a member. */
  role: string | null
}>()

const { isAdmin } = useAdminViewMode()
const { roleLabel } = useOrganizationRoleLabel()
const { t } = useTranslations({
  en: { organizationCard: { members: '{n} member | {n} members', classes: '{n} class | {n} classes', open: 'Open' } },
  fr: { organizationCard: { members: '{n} membre | {n} membres', classes: '{n} classe | {n} classes', open: 'Ouvrir' } },
})
</script>

<style scoped>
.labinux-org-card {
  gap: 12px;
  padding: 20px 22px;
}

.labinux-org-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 10px;
}

.labinux-org-card-head h2 {
  margin: 0;
  color: var(--color-text-primary);
  font-size: 1.125rem;
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
}

.labinux-org-card-counts {
  margin: 0;
  color: var(--color-text-muted);
  font-size: var(--font-size-control);
}

.labinux-org-card-open {
  align-self: flex-start;
}
</style>
