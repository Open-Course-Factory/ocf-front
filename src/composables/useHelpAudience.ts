import { computed } from 'vue'
import { useRoute } from 'vue-router'

/**
 * Who is reading the help. The same pages are served under /help (inside the
 * app) and /help-public (a visitor from the website, no account): a public
 * reader's links stay under /help-public, and buttons that open the app go.
 */
export function useHelpAudience() {
  const route = useRoute()
  const isPublic = computed(() => route.path.startsWith('/help-public'))
  const helpRoot = computed(() => (isPublic.value ? '/help-public' : '/help'))
  return { isPublic, helpRoot }
}
