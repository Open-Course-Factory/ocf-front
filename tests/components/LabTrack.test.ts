/** A lab as a line: on a long one, neighbouring steps have no room for a circle each. */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import LabTrack from '../../src/components/Class/Live/LabTrack.vue'

const circles = (totalSteps: number, ...steps: [step: number, count: number, needsHelp?: boolean][]) => {
  const wrapper = mount(LabTrack, {
    props: { track: { lab: { id: 'a', scenarioId: 's', title: 'Lab', totalSteps, present: 1 }, stops: steps.map(([step, count, needsHelp = false]) => ({ step, count, needsHelp })), done: 0 } },
    global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} } })] }
  })
  return wrapper.findAll('.labinux-lab-track-stop:not(.is-end)').map(stop => `${stop.text()}${stop.classes('is-help') ? ' !' : ''}`)
}

describe('LabTrack', () => {
  it('gives each step its circle when there is room', () => {
    expect(circles(12, [3, 2], [4, 3, true], [5, 2])).toEqual(['2Étape 3', '3Étape 4 !', '2Étape 5'])
  })

  it('puts neighbouring steps of a long lab in one circle, red if one of them needs help', () => {
    expect(circles(37, [1, 8], [4, 1], [5, 1, true], [20, 2])).toEqual(['8Étape 1', '2Étape 4-5 !', '2Étape 20'])
  })
})
