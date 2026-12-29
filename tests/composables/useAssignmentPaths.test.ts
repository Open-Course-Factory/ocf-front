/**
 * A class's labs under their learning paths: each path's labs in its order,
 * the labs given on their own last.
 */
import { describe, it, expect } from 'vitest'
import { isOnPath, pathSections } from '../../src/composables/useAssignmentPaths'
import type { ScenarioAssignment } from '../../src/types/groupScenarios'

const lab = (id: string, place?: { path: string, title: string, position: number, count: number }) => ({
  id, scenario_id: id, group_id: 'g', scope: 'group', is_active: true,
  ...(place && { learning_path_id: place.path, learning_path_title: place.title, path_position: place.position, path_lab_count: place.count })
}) as ScenarioAssignment

describe('pathSections', () => {
  it('groups the labs by path, by title, each in its order, the labs on their own last', () => {
    const sections = pathSections([
      lab('solo'),
      lab('net-2', { path: 'p-net', title: 'Réseau', position: 2, count: 2 }),
      lab('lin-1', { path: 'p-lin', title: 'Linux', position: 1, count: 3 }),
      lab('net-1', { path: 'p-net', title: 'Réseau', position: 1, count: 2 }),
      lab('lin-3', { path: 'p-lin', title: 'Linux', position: 3, count: 3 })
    ])
    expect(sections.map(section => [section.key, section.title, section.labs.map(entry => entry.id)])).toEqual([
      ['p-lin', 'Linux', ['lin-1', 'lin-3']],
      ['p-net', 'Réseau', ['net-1', 'net-2']],
      ['', '', ['solo']]
    ])
  })

  it('puts last a lab its path no longer holds, which has no place', () => {
    const sections = pathSections([
      lab('gone', { path: 'p', title: 'P', position: 0, count: 1 }),
      lab('kept', { path: 'p', title: 'P', position: 1, count: 1 })
    ])
    expect(sections[0].labs.map(entry => entry.id)).toEqual(['kept', 'gone'])
  })

  it('has no section for an empty class', () => {
    expect(pathSections([])).toEqual([])
  })
})

describe('isOnPath', () => {
  it('holds a lab with a place on its path, and neither one taken off nor one given on its own', () => {
    expect(isOnPath({ learning_path_id: 'p', path_position: 2 })).toBe(true)
    expect(isOnPath({ learning_path_id: 'p', path_position: 0 })).toBe(false)
    expect(isOnPath({ learning_path_id: 'p', path_position: 2, removed_from_path: true })).toBe(false)
    expect(isOnPath({})).toBe(false)
  })
})
