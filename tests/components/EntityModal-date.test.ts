/**
 * A date without its time: the visitor picks a day, the API speaks RFC3339
 * (a bare YYYY-MM-DD made ocf-core answer 500, #464).
 */
import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { mountEntityModal, createMockStore } from '../helpers/entityModalHelper'

const store = () => createMockStore({
  fieldList: new Map<string, any>([
    ['expires_at', { label: 'Expires on', type: 'date', display: true, toBeSet: true, toBeEdited: true, required: false }]
  ])
})

async function openOn(entity: Record<string, any>) {
  const w = mountEntityModal({ visible: false, entityStore: store(), entity })
  await w.setProps({ visible: true })
  await nextTick()
  return w
}

describe('EntityModal — date field', () => {
  it('sends the picked day as the end of that day, in RFC3339', async () => {
    const w = await openOn({ id: 'c-1', expires_at: '2027-01-31T22:59:59Z' })
    await w.get('input#expires_at').setValue('2027-02-15')
    await w.get('.btn-primary').trigger('click')
    await nextTick()
    expect((w.emitted('modify')![0][0] as Record<string, any>).expires_at).toBe(new Date('2027-02-15T23:59:59').toISOString())
  })

  it('shows the saved day on the local clock', async () => {
    const w = await openOn({ id: 'c-1', expires_at: '2027-01-31T12:00:00Z' })
    expect((w.get('input#expires_at').element as HTMLInputElement).value)
      .toBe(new Date('2027-01-31T12:00:00Z').toLocaleDateString('sv-SE'))
  })
})
