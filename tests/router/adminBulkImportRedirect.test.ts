/**
 * The admin bulk import page is gone (#460, decision 4): an organisation's
 * row menu on the Organisations page opens its import. Old links and
 * bookmarks land on that page.
 */
import { describe, it, expect } from 'vitest'
import router from '../../src/router'

describe('the old admin bulk import address', () => {
  it('leads to the Organisations page', () => {
    const record = router.resolve('/admin/bulk-import').matched.at(-1)

    expect(record?.redirect).toBe('/admin/organizations')
  })
})
