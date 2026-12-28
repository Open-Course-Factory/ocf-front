/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Where "manage learning paths" leads: a trainer writes the paths of the
 * organization they teach in (ManagePaths.vue), an administrator the
 * platform's (Admin/LearningPaths.vue). The menu and the Parcours page both
 * ask here, so they cannot lead to two places.
 */
import { computed } from 'vue'
import { useAdminViewMode } from './useAdminViewMode'
import { useClassroomEntitlement } from './useClassroomEntitlement'

export function useManagePathsPage() {
  const { canRunClassrooms } = useClassroomEntitlement()
  const { isAdmin } = useAdminViewMode()

  /** '' for whoever writes no path. */
  const managePage = computed(() => canRunClassrooms.value ? '/manage-paths' : isAdmin.value ? '/admin/learning-paths' : '')
  /** Offered only because the person is an administrator: shown with the admin badge. */
  const adminOnly = computed(() => isAdmin.value && !canRunClassrooms.value)

  return { managePage, adminOnly }
}
