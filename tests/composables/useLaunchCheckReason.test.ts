/**
 * What the launch check says to the trainer about a learner: why the lab
 * would not start for them, in the trainer's words, and the lab's needs
 * beside the plan's room.
 */
import { describe, it, expect } from 'vitest'
import { defineComponent, h } from 'vue'
import { mount } from '@vue/test-utils'
import { createTestI18n } from '../helpers/entityModalHelper'
import { useLaunchCheckReason, type LaunchCheckResult } from '../../src/composables/useLaunchCheckReason'

function withReason(locale: 'en' | 'fr' = 'en') {
  let api!: ReturnType<typeof useLaunchCheckReason>
  const i18n = createTestI18n()
  ;(i18n.global.locale as unknown as { value: string }).value = locale
  mount(defineComponent({ setup() { api = useLaunchCheckReason(); return () => h('div') } }), {
    global: { plugins: [i18n] }
  })
  return api
}

const tooBig: LaunchCheckResult = {
  user_id: 'u1', scenario_id: 's1', can_launch: false,
  reason: 'size_over_plan', message: 'The lab\'s 2 machines need 2000 mCPU and 2048 MiB together.',
  fits_now: false, now_reason: 'size_over_plan',
  needs: { machines: 2, cpu: 2000, memory_mb: 2048 },
  plan: { name: 'Solo', max_cpu: 1000, max_memory_mb: 600 }
}

describe('useLaunchCheckReason', () => {
  it('says a lab too big for the plan in the lab\'s needs and the plan\'s room', () => {
    expect(withReason().reasonSentence(tooBig.reason, tooBig.message, tooBig)).toBe(
      'The lab needs 2 vCPU and 2.0 GiB in all; the learner\'s plan allows 1 vCPU and 600 MiB.')
  })

  it('says a known refusal in the trainer\'s words, in French too', () => {
    expect(withReason('fr').reasonSentence('no_access', undefined, tooBig)).toBe('Le lab n\'est pas assigné à cet apprenant.')
  })

  it('says a lab whose extra disks the organization has no room left for', () => {
    expect(withReason('fr').reasonSentence('disk_quota_exceeded', 'This lab needs 8 GB…', tooBig)).toBe(
      'Le lab demande plus de disques supplémentaires qu\'il n\'en reste dans le quota de l\'organisation.')
  })

  it.each([
    ['exam_needs_server', 'This lab contains an exam, and an exam always runs on our servers so that the grade stays reliable. Set the lab to run on our servers.'],
    ['lab_too_big_for_browser', 'This lab has too many machines, switches or cables to run in the browser. Set the lab to run on our servers.'],
    ['machine_needs_server', 'One of this lab\'s machines is a virtual machine or has extra disks, and the browser cannot run it. Set the lab to run on our servers.'],
    ['needs_container', 'This lab needs a server and cannot run in the browser. Set the lab to run on our servers.']
  ])('says what %s means, and that the lab\'s settings must send it to the servers', (reason, sentence) => {
    expect(withReason().reasonSentence(reason, 'scenario needs a container', tooBig)).toBe(sentence)
  })

  it.each([
    ['needs_paid_plan', 'With the learner\'s plan, labs run in their browser only, and this lab runs on our servers.'],
    ['needs_paid_plan_or_device', 'With the learner\'s plan, labs run in their browser only, and their browser cannot start this lab\'s machine. They can open it on another computer, with enough memory and a recent browser.']
  ])('says what %s means for a learner on a free plan', (reason, sentence) => {
    expect(withReason().reasonSentence(reason, 'needs a paid plan', tooBig)).toBe(sentence)
  })

  it('falls back to ocf-core\'s own sentence for a refusal it does not know yet', () => {
    expect(withReason().reasonSentence('brand_new', 'Something new.', tooBig)).toBe('Something new.')
  })

  it('lists what the lab needs and what the plan allows, and nothing when ocf-core did not size them', () => {
    const api = withReason()
    expect(api.needsLine(tooBig)).toBe('The lab needs 2 machines, 2 vCPU and 2.0 GiB.')
    expect(api.planLine(tooBig)).toBe('The plan Solo allows 1 vCPU and 600 MiB.')
    expect(api.needsLine({ ...tooBig, needs: undefined })).toBe('')
    expect(api.planLine({ ...tooBig, plan: undefined })).toBe('')
  })
})
