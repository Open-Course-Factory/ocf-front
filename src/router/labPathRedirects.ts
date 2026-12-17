import type { RouteRecordRaw } from 'vue-router'

/**
 * The URLs that said "scenario" before the product said "lab", each with its
 * new path. Emails, bookmarks and the website still carry the old ones, so
 * they redirect rather than disappear. `:param` segments carry over by name.
 */
const RENAMED_PATHS: Array<[from: string, to: string]> = [
  ['/scenarios', '/labs'],
  // The history is told on each lab now.
  ['/my-scenarios', '/labs'],
  ['/my-labs', '/labs'],
  ['/scenario-editor', '/lab-editor'],
  ['/classes/:id/scenarios', '/classes/:id/labs'],
  ['/admin/scenarios', '/admin/labs'],
  ['/admin/scenario-health', '/admin/lab-health'],
  ['/admin/scenario-steps', '/admin/lab-steps'],
  ['/admin/scenario-step-hints', '/admin/lab-step-hints'],
  ['/admin/scenario-sessions', '/admin/lab-sessions'],
  ['/help/scenarios/:article', '/help/labs/:article'],
  ['/help-public/scenarios/:article', '/help-public/labs/:article'],
  ['/help/classes/scenarios', '/help/classes/labs'],
  ['/help-public/classes/scenarios', '/help-public/classes/labs'],
]

export const labPathRedirects: RouteRecordRaw[] = RENAMED_PATHS.map(([from, to]) => ({
  path: from,
  redirect: route => ({
    path: to.replace(/:(\w+)/g, (_, param: string) => String(route.params[param])),
    query: route.query,
    hash: route.hash,
  }),
}))
