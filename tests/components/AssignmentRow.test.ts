/** A lab of a class in the list: what its row says, and what its buttons ask for. */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import AssignmentRow from '../../src/components/Groups/AssignmentRow.vue'

const assignment = {
  id: 'a1', scenario_id: 'scn-1', group_id: 'g1', scope: 'group', is_active: true,
  scenario: { id: 'scn-1', name: 'intro', title: 'Intro to Linux', difficulty: 'beginner' }
}
const progress = { scenario_id: 'scn-1', total_count: 20, completed_count: 12, avg_grade: 78.4 }

const mountRow = (props: Record<string, unknown> = {}) => mount(AssignmentRow, {
  props: { assignment, progress: null, canEditGroup: true, bulkStarting: false, ...props },
  global: { plugins: [createI18n({ legacy: false, locale: 'fr', messages: { en: {}, fr: {} }, missingWarn: false, fallbackWarn: false })] }
})

describe('AssignmentRow', () => {
  it('says how far the class has got', () => {
    expect(mountRow({ progress }).text()).toContain('terminé par 12 sur 20 · 78 % en moyenne')
    expect(mountRow({ progress: { ...progress, completed_count: 0, avg_grade: null } }).text()).not.toContain('moyenne')
    expect(mountRow().text()).toContain('personne ne l\'a commencé')
    expect(mountRow({ progress: { ...progress, total_count: 0 } }).text()).toContain('personne ne l\'a commencé')
  })

  it('offers neither showing nor starting a lab taken off its learning path', () => {
    const row = mountRow({ assignment: { ...assignment, is_active: false, removed_from_path: true } })
    expect(row.find('[data-testid="toggle-visibility"]').exists()).toBe(false)
    expect(row.find('[data-testid="bulk-start"]').exists()).toBe(false)
  })

  it('keeps the place of the position on a path\'s lab that has none, so the titles line up', () => {
    const row = mountRow({ assignment: { ...assignment, removed_from_path: true }, onPath: true })
    expect(row.find('.labinux-assignment-position.is-empty').exists()).toBe(true)
    expect(mountRow().find('.labinux-assignment-position').exists()).toBe(false)
  })

  it('says a lab was taken off its learning path', () => {
    expect(mountRow({ assignment: { ...assignment, is_active: false, removed_from_path: true } }).text()).toContain('retiré du parcours')
    expect(mountRow().text()).not.toContain('retiré du parcours')
  })

  it('gives the dates that still matter', () => {
    const dated = (start_date: string) => mountRow({ assignment: { ...assignment, start_date, deadline: '2099-06-30T00:00:00Z' } }).text()

    expect(mountRow().text()).toContain('Sans date limite')
    expect(dated('2099-06-01T00:00:00Z')).toMatch(/Ouvre le .*à rendre le /)
    expect(dated('2020-06-01T00:00:00Z')).not.toMatch(/ouvre le/i)
  })

  it('says whether the learners see it, and offers the other', async () => {
    const shown = mountRow()
    expect(shown.get('[data-testid="assignment-visibility"]').text()).toBe('Visible')
    expect(shown.get('[data-testid="toggle-visibility"]').text()).toBe('Masquer')
    await shown.get('[data-testid="toggle-visibility"]').trigger('click')
    expect(shown.emitted('toggle-visibility')).toHaveLength(1)

    const hidden = mountRow({ assignment: { ...assignment, is_active: false } })
    expect(hidden.get('[data-testid="assignment-visibility"]').text()).toBe('Masqué')
    expect(hidden.get('[data-testid="toggle-visibility"]').text()).toBe('Montrer')
  })

  // ocf-core answers no scenario when the lab was deleted; the trainer can
  // still remove it.
  it('says the lab was deleted when the assignment has none', () => {
    const wrapper = mountRow({ assignment: { ...assignment, scenario: undefined } })

    expect(wrapper.text()).toContain('Lab supprimé')
    expect(wrapper.text()).not.toContain('scn-1')
  })

  it('asks for each action of its menu', async () => {
    const wrapper = mountRow()
    for (const action of ['prepare-lab', 'reset', 'export-json', 'export-archive', 'remove']) {
      await wrapper.get('.dropdown-trigger').trigger('click')
      await wrapper.get(`[data-testid="${action}"]`).trigger('click')
      expect(wrapper.emitted(action), action).toHaveLength(1)
    }
    await wrapper.get('[data-testid="bulk-start"]').trigger('click')
    expect(wrapper.emitted('bulk-start')).toHaveLength(1)
  })

  it('cannot be started twice at once', () => {
    expect(mountRow({ bulkStarting: true }).get('[data-testid="bulk-start"]').attributes('disabled')).toBeDefined()
  })

  it('gives whoever may not edit the class no action', () => {
    const wrapper = mountRow({ canEditGroup: false })

    expect(wrapper.findAll('button')).toHaveLength(0)
    expect(wrapper.text()).toContain('Visible')
  })
})
