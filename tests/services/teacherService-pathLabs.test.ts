/**
 * The labs a trainer may put on a path: the organization's own labs, not
 * archived, and the public catalogue, each once, by title.
 */
import { describe, it, expect, vi } from 'vitest'

const get = vi.hoisted(() => vi.fn((url: string) => Promise.resolve({ data: url.startsWith('/organizations/')
  ? [{ id: 'own', title: 'Own lab' }, { id: 'old', title: 'Archived lab', archived_at: '2026-01-01T00:00:00Z' }]
  : [{ id: 'pub', title: 'A public lab' }, { id: 'own', title: 'Own lab', assignments: [{ course_name: '' }] }, { id: 'class', title: 'Class lab', assignments: [{ group_id: 'g' }] }] })))
vi.mock('axios', () => ({ default: { get } }))

import { teacherService } from '../../src/services/domain/scenario/teacherService'

describe('teacherService.listPathLabs', () => {
  it('offers the organization\'s labs still in use and the public catalogue, each once', async () => {
    expect(await teacherService.listPathLabs('org-1')).toEqual([{ id: 'pub', title: 'A public lab' }, { id: 'own', title: 'Own lab' }])
    expect(get).toHaveBeenCalledWith('/organizations/org-1/scenarios')
  })
})
