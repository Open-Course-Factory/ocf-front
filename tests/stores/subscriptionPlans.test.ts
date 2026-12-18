import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Mocks MUST be defined BEFORE imports
vi.mock('axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: {
      request: { use: vi.fn(), eject: vi.fn() },
      response: { use: vi.fn(), eject: vi.fn() }
    }
  }
}))

vi.mock('../../src/services/core/error', () => ({
  handleStoreError: vi.fn((err: any, fallbackKey: string) => fallbackKey)
}))

// The app language, switchable per test.
const appLocale = vi.hoisted(() => ({ value: 'en' }))

vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: appLocale }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: appLocale })
}))

import { useSubscriptionPlansStore } from '../../src/stores/subscriptionPlans'

describe('subscriptionPlans store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  // The plans page shows the catalogue. A contract plan (outside the catalogue,
  // often 0 €) read "Gratuit" there for admins; they manage it in the admin list.
  describe('canViewPlan', () => {
    it.each([
      ['a member, a catalogue plan', { is_active: true, is_catalog: true }, false, true],
      ['a member, a plan not yet active', { is_active: false, is_catalog: true }, false, false],
      ['an admin, a plan not yet active', { is_active: false, is_catalog: true }, true, true],
      ['a member, a contract plan', { is_active: true, is_catalog: false }, false, false],
      ['an admin, a contract plan', { is_active: true, is_catalog: false }, true, false],
    ])('%s → %s', (_label, plan, isAdmin, expected) => {
      expect(useSubscriptionPlansStore().canViewPlan(plan, isAdmin)).toBe(expected)
    })
  })

  describe('fieldList exposes the CPU/RAM budget for admin viewing', () => {
    it('includes max_cpu as a visible read-only field', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_cpu')

      expect(field).toBeDefined()
      expect(field!.display).toBe(true)
      expect(field!.toBeSet).toBe(false)
      expect(field!.toBeEdited).toBe(false)
    })

    it('includes max_memory_mb as a visible read-only field', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_memory_mb')

      expect(field).toBeDefined()
      expect(field!.display).toBe(true)
      expect(field!.toBeSet).toBe(false)
      expect(field!.toBeEdited).toBe(false)
    })

    it('formats max_cpu values (mCPU on wire) as vCPU floats', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_cpu')

      expect(field!.displayValue).toBeTypeOf('function')
      // Backend stores integer millicores; UI shows vCPU (drops trailing .0).
      expect(field!.displayValue!(8000)).toBe('8 vCPU')
      expect(field!.displayValue!(500)).toBe('0.5 vCPU')
      expect(field!.displayValue!(2500)).toBe('2.5 vCPU')
    })

    it('formats max_memory_mb values with a GiB/MiB unit (never raw bytes)', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_memory_mb')

      expect(field!.displayValue).toBeTypeOf('function')
      // Regression for the original bug: 4096 MiB used to render as "4.00 KB"
      // because EntityCard.formatStorageSize treated the number as bytes.
      expect(field!.displayValue!(4096)).toBe('4.0 GiB')
      expect(field!.displayValue!(16384)).toBe('16 GiB')
    })

    it('renders a zero max_cpu as a plain zero, never as "unlimited"', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_cpu')

      expect(field!.displayValue!(0)).toBe('0 vCPU')
    })

    it('renders a zero max_memory_mb as a plain zero, never as "unlimited"', () => {
      const store = useSubscriptionPlansStore()
      const field = store.fieldList.get('max_memory_mb')

      expect(field!.displayValue!(0)).toBe('0 MiB')
    })

    it('uses translated labels for created_at and updated_at (no raw key fallback)', () => {
      const store = useSubscriptionPlansStore()
      const createdAt = store.fieldList.get('created_at')
      const updatedAt = store.fieldList.get('updated_at')

      // Label should be the translation key, NOT the english fallback string
      // (proves t() is being called rather than passing the raw label "Created At")
      expect(createdAt!.label).toBe('subscriptionPlans.created_at')
      expect(updatedAt!.label).toBe('subscriptionPlans.updated_at')
    })
  })

  describe('boolean toggles render as a checkbox, not a text input', () => {
    // network_access_enabled and data_persistence_enabled are Go bools; a
    // plain "input" field left the admin typing into a text box with no
    // way to actually flip the value, which is how this bug was reported.
    it.each(['network_access_enabled', 'data_persistence_enabled'])(
      'declares %s as an editable checkbox',
      (fieldName) => {
        const store = useSubscriptionPlansStore()
        const field = store.fieldList.get(fieldName)

        expect(field).toBeDefined()
        expect(field!.type).toBe('checkbox')
        expect(field!.toBeSet).toBe(true)
        expect(field!.toBeEdited).toBe(true)
      }
    )
  })
})

describe('subscriptionPlans store - prices follow the app language', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  afterEach(() => {
    appLocale.value = 'en'
  })

  it('shows an English price to an English user', () => {
    appLocale.value = 'en'
    expect(useSubscriptionPlansStore().formatPrice(1999, 'EUR')).toBe('€19.99')
  })

  it('shows a French price to a French user', () => {
    appLocale.value = 'fr'
    expect(useSubscriptionPlansStore().formatPrice(1999, 'EUR')).toBe('19,99\u00a0€')
  })
})
