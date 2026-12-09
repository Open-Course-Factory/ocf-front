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

/**
 * Terminal supervision service — the teacher-facing "class wall" data source and
 * the supervise WebSocket URL builder.
 */

import axios from 'axios'
import { apiWebSocketUrl } from '../../../utils/webSocketAuth'

export interface LiveSession {
  session_id: string
  user_id: string
  user_name?: string
  name?: string
  lab_run_id?: string
  lab_machine?: string
  lab_title?: string
}

export const supervisionService = {
  /**
   * List the active terminal sessions of a class group (the wall a teacher sees).
   * No /api/v1/ prefix — the axios interceptor adds it (a double prefix 404s).
   */
  async getGroupLiveSessions(groupId: string): Promise<LiveSession[]> {
    const response = await axios.get(`/class-groups/${groupId}/terminal-sessions`)
    return response.data
  }
}

/**
 * Build the supervise WebSocket URL for a learner session. Role and control are
 * enforced server-side by ocf-core, so the client URL just targets
 * /terminals/:id/supervise.
 */
export function buildSuperviseWsUrl(sessionId: string): string {
  return apiWebSocketUrl(`/terminals/${sessionId}/supervise`)
}
