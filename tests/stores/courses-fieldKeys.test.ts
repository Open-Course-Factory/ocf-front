import { describe, it, expect, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('axios', () => ({
  default: {
    get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn(),
    defaults: { baseURL: '', timeout: 30000, headers: { common: {} } },
    interceptors: { request: { use: vi.fn(), eject: vi.fn() }, response: { use: vi.fn(), eject: vi.fn() } }
  }
}))

vi.mock('../../src/composables/useTranslations', () => ({
  useTranslations: () => ({ t: (key: string) => key, te: () => true, locale: { value: 'en' } }),
  useStoreTranslations: () => ({ t: (key: string) => key, te: () => true, locale: { value: 'en' } })
}))

import { useCoursesStore } from '../../src/stores/courses'

// The keys GET /courses/:id returns (ocf-core CourseOutput). EntityModal fills
// each editable field from entity[key] and sends it back under the same key, so
// a key the API does not return is sent back as "" and clears the field.
const courseFromApi = {
  id: 'c1', name: 'linux', theme: '', format: 0, author_email: 'a@example.org', category: 'sysadmin',
  version: '1', title: 'Linux', subtitles: 'Basics', header: 'h', footer: 'f', logo: 'l',
  description: 'd', course_id_str: '', ScheduleId: '', prelude: 'p', learning_objectives: 'o', chapters: []
}

describe('courses store - form fields match the course the API returns', () => {
  it('names every editable field as the API returns it', () => {
    setActivePinia(createPinia())
    const store = useCoursesStore()

    const editable = [...store.fieldList.entries()].filter(([, f]) => f.toBeEdited).map(([key]) => key)

    expect(editable.filter(key => !(key in courseFromApi))).toEqual([])
  })
})
