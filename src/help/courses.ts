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

import { BookOpen } from 'lucide-vue-next'
import type { useHelpRegistryStore } from '../stores/helpRegistry'

export function registerCoursesHelp(store: ReturnType<typeof useHelpRegistryStore>) {
  store.registerSection({
    id: 'courses',
    title: {
      en: 'Courses',
      fr: 'Cours'
    },
    description: {
      en: 'Design a course and write its content.',
      fr: 'Concevoir un cours et rédiger son contenu.'
    },
    icon: BookOpen,
    featureFlag: 'course_conception',
    items: [
      {
        route: 'courses/structure',
        component: () => import('../components/Pages/Help/CourseStructure.vue'),
        title: {
          en: 'Course structure',
          fr: 'Structure des cours'
        },
        description: {
          en: 'How course content is organised.',
          fr: 'Comment les contenus pédagogiques sont organisés.'
        }
      },
      {
        route: 'courses/content',
        component: () => import('../components/Pages/Help/CourseContent.vue'),
        title: {
          en: 'Content creation',
          fr: 'Création de contenu'
        },
        description: {
          en: 'Writing and structuring course content.',
          fr: 'Rédiger et structurer le contenu pédagogique.'
        }
      }
    ]
  })
}
