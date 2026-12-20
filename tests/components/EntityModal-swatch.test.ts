/**
 * A colour picked from a list: the form shows the swatch of the colour chosen
 * beside its select, and follows the choice.
 */
import { describe, it, expect } from 'vitest'
import { nextTick } from 'vue'
import { mountEntityModal, createMockStore } from '../helpers/entityModalHelper'

const swatches: Record<string, string> = { green: 'rgb(4, 120, 87)', rose: 'rgb(225, 29, 72)' }
const store = () => createMockStore({
  fieldList: new Map<string, any>([
    ['color', { label: 'Colour', type: 'select', display: true, toBeSet: true, toBeEdited: true, required: true,
      options: [{ value: 'green', text: 'Green' }, { value: 'rose', text: 'Rose' }], swatchOf: (value: string) => swatches[value] }]
  ])
})

describe('EntityModal — swatch', () => {
  it('shows the swatch of the colour chosen, and changes it with the choice', async () => {
    const w = mountEntityModal({ visible: false, entityStore: store(), entity: { id: 't-1', color: 'green' } })
    await w.setProps({ visible: true })
    await nextTick()

    expect((w.get('[data-testid="swatch-color"]').element as HTMLElement).style.background).toBe(swatches.green)
    await w.get('select#color').setValue('rose')
    expect((w.get('[data-testid="swatch-color"]').element as HTMLElement).style.background).toBe(swatches.rose)
  })
})
