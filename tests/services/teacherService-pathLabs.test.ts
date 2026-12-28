/**
 * The labs a trainer may put on a path come from ocf-core's one list of
 * them (scenarioHooks.AssignablePathLabs), the list the path's save checks.
 */
import { describe, it, expect, vi } from 'vitest'

const LABS = [{ id: 'pub', title: 'A public lab', is_public: true }, { id: 'own', title: 'Own lab', is_public: false }]
const get = vi.hoisted(() => vi.fn())
vi.mock('axios', () => ({ default: { get } }))

import { teacherService } from '../../src/services/domain/scenario/teacherService'

describe('teacherService.listPathLabs', () => {
  it('reads the labs ocf-core lets the trainer put on a path of the organization', async () => {
    get.mockResolvedValue({ data: LABS })
    expect(await teacherService.listPathLabs('org-1')).toEqual(LABS)
    expect(get).toHaveBeenCalledWith('/organizations/org-1/learning-path-labs')
  })
})
