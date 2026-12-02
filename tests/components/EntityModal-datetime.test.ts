/**
 * A date with its time: the API speaks RFC3339, the form the visitor's own
 * clock (a datetime-local input).
 */
import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { mountEntityModal, createMockStore } from '../helpers/entityModalHelper'

const store = () => createMockStore({
  fieldList: new Map<string, any>([
    ['publish_at', { label: 'Published on', type: 'datetime', display: true, toBeSet: true, toBeEdited: true, required: true }]
  ])
})

// What a datetime-local input shows for an instant, on this machine's clock.
// The form fills itself when it opens.
async function openOn(entity: Record<string, any>) {
  const w = mountEntityModal({ visible: false, entityStore: store(), entity })
  await w.setProps({ visible: true })
  await nextTick()
  return w
}

const localInput = (iso: string) => {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

describe('EntityModal — datetime field', () => {
  it('shows the saved instant on the local clock and sends back the one picked', async () => {
    const w = await openOn({ id: 'c-1', publish_at: '2026-12-07T08:00:00Z' })
    const input = w.get('input#publish_at')
    expect(input.attributes('type')).toBe('datetime-local')
    expect((input.element as HTMLInputElement).value).toBe(localInput('2026-12-07T08:00:00Z'))

    await input.setValue('2026-12-14T09:30')
    await w.get('.btn-primary').trigger('click')
    await nextTick()
    expect((w.emitted('modify')![0][0] as Record<string, any>).publish_at).toBe(new Date('2026-12-14T09:30').toISOString())
  })

  it('sends an untouched instant back as it came', async () => {
    const w = await openOn({ id: 'c-1', publish_at: '2026-12-07T08:00:00Z' })
    await w.get('.btn-primary').trigger('click')
    await nextTick()
    expect((w.emitted('modify')![0][0] as Record<string, any>).publish_at).toBe('2026-12-07T08:00:00.000Z')
  })
})
