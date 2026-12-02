/**
 * The product says "lab", so do its URLs. The old "scenario" paths still live
 * in emails, bookmarks and the website: each one redirects to its new path,
 * keeping its parameters and its query.
 */

import { describe, it, expect } from 'vitest'
import router from '../../src/router'

/** Same helper as classRoutes.test.ts: follow the redirect without the guards. */
function destinationOf(url: string): string {
  const resolved = router.resolve(url)
  const redirect = resolved.matched.at(-1)?.redirect

  if (typeof redirect !== 'function') {
    throw new Error(`${url} does not redirect anywhere`)
  }
  return router.resolve(redirect(resolved) as never).fullPath
}

describe('the lab URLs', () => {
  it.each([
    ['/labs', 'ScenarioLauncher'],
    ['/my-labs', 'MyScenarios'],
    ['/lab-editor', 'ScenarioEditor'],
    ['/classes/g-1/labs', 'ClassScenarios'],
    ['/admin/labs', 'AdminScenarios'],
    ['/admin/lab-health', 'AdminScenarioHealth'],
    ['/admin/lab-steps', 'AdminScenarioSteps'],
    ['/admin/lab-step-hints', 'AdminScenarioStepHints'],
    ['/admin/lab-sessions', 'AdminScenarioSessions'],
  ])('serves %s under its unchanged route name', (path, name) => {
    expect(router.resolve(path).name).toBe(name)
  })

  it.each([
    ['/scenarios?scenario=sc-1', '/labs?scenario=sc-1'],
    ['/my-scenarios', '/my-labs'],
    ['/scenario-editor?scenario=sc-1', '/lab-editor?scenario=sc-1'],
    ['/classes/g-1/scenarios', '/classes/g-1/labs'],
    ['/admin/scenarios', '/admin/labs'],
    ['/admin/scenario-health', '/admin/lab-health'],
    ['/admin/scenario-steps', '/admin/lab-steps'],
    ['/admin/scenario-step-hints', '/admin/lab-step-hints'],
    ['/admin/scenario-sessions', '/admin/lab-sessions'],
    ['/help/scenarios/getting-started', '/help/labs/getting-started'],
    ['/help-public/scenarios/creation', '/help-public/labs/creation'],
    ['/help/classes/scenarios', '/help/classes/labs'],
    ['/help-public/classes/scenarios', '/help-public/classes/labs'],
  ])('redirects the old %s to %s', (from, to) => {
    expect(destinationOf(from)).toBe(to)
  })
})
