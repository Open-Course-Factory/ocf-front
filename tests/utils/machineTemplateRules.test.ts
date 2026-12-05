import { describe, it, expect } from 'vitest'
import { blockDiskAllowed, diskProblem, canAddDisk, smallestSizeKey, distributionsForKind, templateRuntimes } from '../../src/utils/machineTemplateRules'

const sizes = [
  { key: 'XS', sort_order: 0 },
  { key: 'S', sort_order: 1 },
  { key: 'M', sort_order: 2 },
  { key: 'L', sort_order: 3 }
]

describe('machine template rules', () => {
  it('allows block disks on a VM only', () => {
    expect(blockDiskAllowed('vm')).toBe(true)
    expect(blockDiskAllowed('container')).toBe(false)
  })

  it('names what is wrong with a disk, nothing when it is valid', () => {
    expect(diskProblem({ name: 'data', size_gb: 10, type: 'filesystem', path: '/srv/data' }, 'container')).toBe('')
    expect(diskProblem({ name: '', size_gb: 10, type: 'block' }, 'vm')).toBe('name')
    expect(diskProblem({ name: 'd', size_gb: 0, type: 'block' }, 'vm')).toBe('size')
    expect(diskProblem({ name: 'd', size_gb: 65, type: 'block' }, 'vm')).toBe('size')
    expect(diskProblem({ name: 'd', size_gb: 4, type: 'filesystem', path: '' }, 'vm')).toBe('path')
    expect(diskProblem({ name: 'd', size_gb: 4, type: 'block' }, 'container')).toBe('block_needs_vm')
  })

  it('stops at four disks', () => {
    expect(canAddDisk([])).toBe(true)
    expect(canAddDisk(new Array(3).fill({}))).toBe(true)
    expect(canAddDisk(new Array(4).fill({}))).toBe(false)
  })

  it('picks the largest of the minimum sizes, the catalog first size when none is set', () => {
    expect(smallestSizeKey(sizes, [])).toBe('XS')
    expect(smallestSizeKey(sizes, [undefined, 's'])).toBe('S')
    expect(smallestSizeKey(sizes, ['M', 'S'])).toBe('M')
    expect(smallestSizeKey([], ['M'])).toBe('M')
    expect(smallestSizeKey([], [])).toBe('')
  })

  it('keeps distributions that support the kind, and every one that says nothing', () => {
    const list = [
      { name: 'debian', instance_kinds: ['container', 'vm'] },
      { name: 'opnsense', instance_kinds: ['vm'] },
      { name: 'alpine' }
    ] as any[]
    expect(distributionsForKind(list, 'container').map(d => d.name)).toEqual(['debian', 'alpine'])
    expect(distributionsForKind(list, 'vm').map(d => d.name)).toEqual(['debian', 'opnsense', 'alpine'])
  })
  it('runs where its kind says, and in the browser when it is ready for it', () => {
    expect(templateRuntimes({ instance_kind: 'vm', browser_ready: false })).toEqual(['vm'])
    expect(templateRuntimes({ instance_kind: 'container', browser_ready: true })).toEqual(['container', 'browser'])
  })
})
