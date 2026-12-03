/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.

 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.

 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */

import { defineStore } from 'pinia'
import { ref, computed, type Component } from 'vue'
import { useFeatureFlags } from '../composables/useFeatureFlags'

export interface BilingualText {
  en: string
  fr: string
}

export interface HelpItem {
  route: string
  title: BilingualText
  description: BilingualText
  component?: () => Promise<any>
  /** Listed only while this platform switch is on. */
  featureFlag?: string
}

export interface HelpSection {
  id: string
  title: BilingualText
  description: BilingualText
  icon: Component
  featureFlag?: string
  items: HelpItem[]
}

export const useHelpRegistryStore = defineStore('helpRegistry', () => {
  const sections = ref<HelpSection[]>([])

  function clearSections() {
    sections.value = []
  }

  function registerSection(section: HelpSection) {
    const existing = sections.value.findIndex(s => s.id === section.id)
    if (existing !== -1) {
      sections.value[existing] = section
    } else {
      sections.value.push(section)
    }
  }

  const filteredSections = computed(() => {
    const { isEnabled } = useFeatureFlags()
    const shown = (item: { featureFlag?: string }) => !item.featureFlag || isEnabled(item.featureFlag)
    return sections.value
      .filter(shown)
      .map(section => ({ ...section, items: section.items.filter(shown) }))
  })

  return {
    sections,
    clearSections,
    registerSection,
    filteredSections
  }
})
