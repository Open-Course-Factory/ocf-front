<!--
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
-->

<template>
  <div class="my-sessions-page">
    <div class="page-header">
      <h2>{{ t('terminalMySessions.title') }}</h2>
      <div class="sync-info" v-if="lastSyncTime">
        <small class="text-muted">
          <i class="fas fa-sync"></i>
          {{ t('terminalMySessions.lastSync') }}: {{ formatSyncTime(lastSyncTime) }}
        </small>
      </div>
    </div>

    <div class="sessions-section">
      <div class="section-header">
        <h3>{{ t('terminalMySessions.activeSessions') }} ({{ activeSessionsCount }})</h3>
        <div class="header-actions">
          <!-- Group Filter (only if feature flag is enabled) -->
          <select
            v-if="canFilterByGroups"
            v-model="selectedGroupFilter"
            class="group-filter-select"
            :title="t('terminalMySessions.filterByGroup')"
          >
            <option value="all">{{ t('terminalMySessions.allGroups') }}</option>
            <option
              v-for="group in groupStore.entities"
              :key="group.id"
              :value="group.id"
            >
              {{ group.display_name || group.name }}
            </option>
          </select>

          <!-- Bouton de synchronisation globale.
               The three controls below act on the caller's OWN terminals, so they
               are inert while a class is being read: stay in place, disabled. -->
          <button
            class="btn btn-info"
            @click="syncAllSessions"
            :disabled="isSyncing || isGroupMode"
            :title="isGroupMode ? t('terminalMySessions.tooltipOwnSessionsOnly') : t('terminalMySessions.tooltipSyncAll')"
          >
            <i :class="isSyncing ? 'fas fa-spinner fa-spin' : 'fas fa-sync-alt'"></i>
            {{ isSyncing ? t('terminalMySessions.buttonSyncing') : t('terminalMySessions.buttonSync') }}
          </button>
          <router-link to="/terminal-creation" class="btn btn-primary">
            <i class="fas fa-plus"></i>
            {{ t('terminalMySessions.buttonNewSession') }}
          </router-link>
          <!-- Bouton global pour masquer toutes les sessions inactives -->
          <button
            class="btn btn-warning"
            @click="hideAllInactiveSessions"
            :disabled="inactiveSessionsCount === 0 || isGroupMode"
            :title="isGroupMode ? t('terminalMySessions.tooltipOwnSessionsOnly') : t('terminalMySessions.tooltipHideAll')"
          >
            <i class="fas fa-eye-slash"></i>
            {{ t('terminalMySessions.buttonHideAllInactive') }}
          </button>
          <!-- Toggle pour afficher/masquer les sessions cachées -->
          <label class="toggle-hidden-label" :title="isGroupMode ? t('terminalMySessions.tooltipOwnSessionsOnly') : ''">
            <input
              type="checkbox"
              v-model="showHiddenTerminals"
              class="toggle-hidden-checkbox"
              :disabled="isGroupMode"
            />
            <span>{{ t('terminalMySessions.buttonShowHidden') }}</span>
          </label>
        </div>
      </div>

      <!-- A class the caller does not manage: the backend refuses the listing, so
           say why and offer the way back rather than showing an empty page. -->
      <div v-if="groupAccessDenied" class="group-denied" data-testid="group-access-denied">
        <i class="fas fa-lock fa-2x"></i>
        <h4>{{ t('terminalMySessions.groupForbiddenTitle') }}</h4>
        <p>{{ t('terminalMySessions.groupForbiddenBody') }}</p>
        <button class="btn btn-secondary" data-testid="back-to-my-sessions" @click="clearGroupFilter">
          <i class="fas fa-arrow-left"></i>
          {{ t('terminalMySessions.backToMySessions') }}
        </button>
      </div>

      <template v-else>
      <!-- Reading a class: name it, and say plainly that these sessions are not
           the caller's to drive. Live control lives on the supervision wall. -->
      <div v-if="isGroupMode" class="group-context-bar" data-testid="group-context-bar">
        <span class="group-context-label">
          <i class="fas fa-users"></i>
          {{ t('terminalMySessions.viewingClass', { name: selectedGroupName }) }}
        </span>
        <span class="group-context-hint">{{ t('terminalMySessions.classReadOnly') }}</span>
        <router-link
          class="btn btn-secondary btn-sm"
          data-testid="supervise-class"
          :to="`/classes/${selectedGroupFilter}/live`"
        >
          <i class="fas fa-eye"></i>
          {{ t('terminalMySessions.superviseClass') }}
        </router-link>
      </div>

      <!-- Message d'erreur global (utilise le nouveau composant ErrorAlert) -->
      <ErrorAlert
        :message="error"
        @dismiss="error = ''; loadSessions()"
      />

      <div v-if="isLoading && allSessions.length === 0" class="loading-section">
        <i class="fas fa-spinner fa-spin"></i> {{ t('terminalMySessions.loadingSessions') }}
      </div>

      <div v-if="allSessions.length > 0">
        <!-- Active sessions -->
        <div v-if="activeSessions.length === 0" class="empty-active-section">
          <i class="fas fa-check-circle"></i>
          <span>{{ t('terminalMySessions.noActiveSessions') }}</span>
          <router-link v-if="!isGroupMode" to="/terminal-creation" class="btn btn-primary btn-sm">
            <i class="fas fa-plus"></i>
            {{ t('terminalMySessions.buttonNewSession') }}
          </router-link>
        </div>
        <div v-else class="sessions-grid">
          <template v-for="session in activeSessions" :key="session.id || session.session_id">
            <div :class="['session-card', { 'dropdown-open': openDropdowns.has(session.id || session.session_id) }]">
            <!-- Compact header with all info in one line -->
            <div class="card-header">
              <div class="header-left">
                <!-- Terminal name with inline edit -->
                <div v-if="!editingNames.has(session.id)" class="session-title-display">
                  <h5 class="session-name">{{ getTerminalDisplayName(session) }}</h5>
                  <button
                    v-if="canEditName(session)"
                    class="btn-icon btn-edit-name"
                    @click="startEditingName(session.id, session.name)"
                    :title="t('terminals.editName')"
                  >
                    <i class="fas fa-pencil-alt"></i>
                  </button>
                </div>
                <div v-else class="session-title-edit">
                  <input
                    v-model="editingNames.get(session.id)!.value"
                    type="text"
                    class="name-input-compact"
                    :placeholder="t('terminals.namePlaceholder')"
                    maxlength="255"
                    @keyup.enter="saveName(session.id)"
                    @keyup.esc="cancelEditingName(session.id)"
                    :disabled="savingNames.has(session.id)"
                  />
                  <button class="btn-icon" @click="saveName(session.id)" :disabled="savingNames.has(session.id)">
                    <i class="fas fa-check"></i>
                  </button>
                  <button class="btn-icon" @click="cancelEditingName(session.id)" :disabled="savingNames.has(session.id)">
                    <i class="fas fa-times"></i>
                  </button>
                </div>

                <!-- Compact metadata -->
                <div class="session-metadata">
                  <span v-if="isGroupMode" class="metadata-item learner-badge" :title="t('terminalMySessions.sessionOwner')">
                    <i class="fas fa-user-graduate"></i>
                    {{ learnerName(session) }}
                  </span>
                  <!-- A lab run's main machine does not speak for its other machines. -->
                  <span v-if="session.instance_type && !session.lab_terminals" class="metadata-item" :title="t('terminalMySessions.instanceType')">
                    <i class="fas fa-microchip"></i>
                    {{ getInstanceName(session.instance_type) }}
                  </span>
                  <!-- Each machine of a lab run opens its own console; the run's actions act on all of them. -->
                  <span v-if="session.lab_terminals" class="metadata-item" data-testid="lab-run-machines" :title="t('terminalMySessions.labMachines')">
                    <i class="fas fa-network-wired"></i>
                    <button
                      v-for="machine in session.lab_terminals"
                      :key="machine.session_id"
                      type="button"
                      class="btn btn-link btn-sm ocf-lab-machine-console"
                      :data-testid="'lab-machine-console-' + machine.session_id"
                      :disabled="getEffectiveSessionState(machine) !== 'running' || !consoleOpensAnywhere(machine)"
                      :title="t('terminalMySessions.openMachineConsole', { name: machine.lab_machine })"
                      @click="openLabMachineConsole(machine)"
                    >{{ machine.lab_machine }}</button>
                  </span>
                  <span v-if="session.lab_terminals" class="metadata-item size-badge" data-testid="lab-run-sizes" :title="t('terminalMySessions.machineSizeLabel')">
                    <i class="fas fa-memory"></i>
                    {{ t('terminalMySessions.labMachineCount', { n: session.lab_terminals.length }) }} · {{ sizeSummary(session.lab_terminals.map(machine => machine.machine_size)) }}
                  </span>
                  <span v-else-if="session.machine_size" class="metadata-item size-badge" :title="t('terminalMySessions.machineSizeLabel')">
                    <i class="fas fa-memory"></i>
                    {{ session.machine_size.toUpperCase() }}
                  </span>
                  <!-- Only the backend knows which machines use the quota. -->
                  <span
                    v-if="session.counts_toward_quota === false"
                    class="metadata-item ocf-quota-free-badge"
                    data-testid="session-quota-free"
                    :title="t('terminalMySessions.quotaFreeTooltip')"
                  >
                    <i class="fas fa-pause-circle"></i>
                    {{ t('terminalMySessions.quotaFree') }}
                  </span>
                  <span
                    class="metadata-item network-badge"
                    :class="sessionHasNetwork(session) ? 'network-on' : 'network-off'"
                    :title="sessionHasNetwork(session) ? t('terminalMySessions.networkOn') : t('terminalMySessions.networkOff')"
                  >
                    <i :class="sessionHasNetwork(session) ? 'fas fa-globe' : 'fas fa-ban'"></i>
                  </span>
                  <span v-if="showsExpiry(session)" class="metadata-item" :data-test="`session-expiry-${session.session_id}`" :title="expiryTooltip(session)">
                    <i class="fas fa-clock"></i>
                    {{ formatDate(session.expires_at) }}
                  </span>
                </div>
              </div>

              <div class="header-right">
                <!-- State badge -->
                <span :class="['status-badge', getStateBadgeClass(getEffectiveSessionState(session))]" :title="getStateLabel(getEffectiveSessionState(session))">
                  <i class="fas fa-circle"></i>
                  {{ transitioningLabel(session) || getStateLabel(getEffectiveSessionState(session)) }}
                </span>

                <!-- Auto-delete countdown for stopped sessions -->
                <span
                  v-if="getEffectiveSessionState(session) === 'stopped' && session.idle_until"
                  class="idle-countdown"
                  :title="idleCountdownLabel(session.idle_until)"
                >
                  <i class="fas fa-hourglass-half"></i>
                  {{ idleCountdownLabel(session.idle_until) }}
                </span>

                <!-- Action buttons. Every one of them drives a terminal the caller
                     owns — open, resume, stop, destroy, share, sync. None of that is
                     the caller's to do on a learner's session, and the backend would
                     refuse it, so in class view the card carries no controls and the
                     context bar routes to supervision instead. -->
                <div v-if="!isGroupMode" class="card-actions-compact">
                  <LabRunActions v-if="session.lab_terminals" :terminals="session.lab_terminals" :run="runOf(session)" @stopped="loadSessions" />
                  <!-- Open-in-page: available for running AND stopped sessions
                       (stopped → user can review command history in the detail view).
                       Only hidden once the session reaches 'deleted' (no container, no history left to inspect). -->
                  <router-link
                    v-else-if="getEffectiveSessionState(session) !== 'deleted'"
                    class="btn-icon btn-view"
                    :to="{ name: 'TerminalSessionView', params: { sessionId: session.session_id } }"
                    :title="t('terminalMySessions.buttonOpenInPage')"
                  >
                    <i class="fas fa-desktop"></i>
                  </router-link>
                  <!-- Open-in-tab: only when running (a stopped session can't be attached to).
                       A machine in the learner's browser lives in its run page: no tab of its own. -->
                  <button
                    v-if="getEffectiveSessionState(session) === 'running' && consoleOpensAnywhere(session) && !session.lab_terminals"
                    class="btn-icon btn-primary"
                    @click="openTerminalInNewTab(session.session_id)"
                    :title="t('terminalMySessions.buttonOpen')"
                  >
                    <i class="fas fa-external-link-alt"></i>
                  </button>

                  <!-- Play: only when stopped -->
                  <button
                    v-if="getEffectiveSessionState(session) === 'stopped'"
                    class="btn-icon btn-play"
                    :data-testid="'btn-start-' + session.session_id"
                    @click="handleStartSession(session.session_id)"
                    :disabled="!!transitioning[session.session_id]"
                    :title="t('terminalMySessions.tooltipStart')"
                  >
                    <i class="fas fa-play"></i>
                  </button>

                  <!-- Stop: only when running.
                       For ephemeral sessions, the button stays visible but is disabled
                       (grayed) with a tooltip explaining why — Stop preserves a disk
                       that doesn't exist for ephemeral sessions, so the user should
                       use Destroy (trash) instead. We keep the affordance visible so
                       the user can see the tooltip and understand the difference. -->
                  <!-- A lab run has no pause: stopping one machine deletes them all. -->
                  <button
                    v-if="getEffectiveSessionState(session) === 'running' && !session.lab_terminals"
                    class="btn-icon btn-stop"
                    :data-testid="'btn-stop-' + session.session_id"
                    @click="handleStopSession(session.session_id)"
                    :disabled="!isSessionPersistent(session) || !!transitioning[session.session_id]"
                    :title="isSessionPersistent(session) ? t('terminalMySessions.tooltipStop') : t('terminalMySessions.tooltipStopEphemeral')"
                  >
                    <i class="fas fa-stop"></i>
                  </button>

                  <!-- Trash: visible whenever not deleted. A lab run's entry stops it as one, above. -->
                  <button
                    v-if="getEffectiveSessionState(session) !== 'deleted' && !session.lab_terminals"
                    class="btn-icon btn-trash"
                    :data-testid="'btn-trash-' + session.session_id"
                    @click="askDeleteSession(session.session_id)"
                    :disabled="!!transitioning[session.session_id]"
                    :title="t('terminalMySessions.tooltipDelete')"
                  >
                    <i class="fas fa-trash"></i>
                  </button>

                  <!-- Dropdown menu for additional actions: only when running. A machine
                       in the learner's browser has no link or embed to share, and
                       nothing to sync with tt-backend. -->
                  <div
                    v-if="getEffectiveSessionState(session) === 'running' && consoleOpensAnywhere(session) && !session.lab_terminals"
                    class="dropdown-container"
                    :ref="(el) => dropdownRefs.set(session.id || session.session_id, el as HTMLElement)"
                  >
                    <button
                      class="btn-icon"
                      @click.stop="toggleDropdown(session.id || session.session_id)"
                      :title="t('terminalMySessions.moreActions')"
                    >
                      <i class="fas fa-ellipsis-v"></i>
                    </button>

                    <div v-if="openDropdowns.has(session.id || session.session_id)" class="dropdown-menu" @click.stop>
                      <!-- Copy URL -->
                      <button class="dropdown-item" @click="copyUrlToClipboard(session.session_id); closeDropdown(session.id || session.session_id)">
                        <i class="fas fa-link"></i>
                        <span>{{ copiedSessions.has(session.session_id) ? t('terminalMySessions.copied') : t('terminalMySessions.copyLink') }}</span>
                      </button>

                      <!-- Copy iframe code -->
                      <button class="dropdown-item" @click="copyIframeCode(session.session_id); closeDropdown(session.id || session.session_id)">
                        <i class="fas fa-code"></i>
                        <span>{{ copiedIframes.has(session.session_id) ? t('terminalMySessions.copiedIframe') : t('terminalMySessions.copyIframeCode') }}</span>
                      </button>

                      <!-- Sync session -->
                      <button
                        class="dropdown-item"
                        @click="syncSession(session.session_id); closeDropdown(session.id || session.session_id)"
                        :title="t('terminalMySessions.tooltipSync')"
                      >
                        <i class="fas fa-sync"></i>
                        <span>{{ t('terminalMySessions.buttonSyncSession') }}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          </template>
        </div>

        <!-- Collapsible inactive sessions -->
        <div v-if="inactiveSessions.length > 0" class="inactive-section">
          <div class="sessions-separator sessions-separator-toggle" @click="showInactiveSessions = !showInactiveSessions">
            <div class="separator-line"></div>
            <span class="separator-label">
              <i class="fas fa-chevron-down separator-chevron" :class="{ rotated: !showInactiveSessions }"></i>
              {{ t('terminalMySessions.inactiveSessions') }} ({{ inactiveSessions.length }})
            </span>
            <div class="separator-line"></div>
          </div>

          <div v-show="showInactiveSessions" class="sessions-grid">
            <template v-for="session in inactiveSessions" :key="session.id || session.session_id">
              <div :class="['session-card', 'inactive-terminal', { 'dropdown-open': openDropdowns.has(session.id || session.session_id) }]">
                <!-- Compact header with all info in one line -->
                <div class="card-header">
                  <div class="header-left">
                    <!-- Terminal name with inline edit -->
                    <div v-if="!editingNames.has(session.id)" class="session-title-display">
                      <h5 class="session-name">{{ getTerminalDisplayName(session) }}</h5>
                      <button
                        v-if="canEditName(session)"
                        class="btn-icon btn-edit-name"
                        @click="startEditingName(session.id, session.name)"
                        :title="t('terminals.editName')"
                      >
                        <i class="fas fa-pencil-alt"></i>
                      </button>
                    </div>
                    <div v-else class="session-title-edit">
                      <input
                        v-model="editingNames.get(session.id)!.value"
                        type="text"
                        class="name-input-compact"
                        :placeholder="t('terminals.namePlaceholder')"
                        maxlength="255"
                        @keyup.enter="saveName(session.id)"
                        @keyup.esc="cancelEditingName(session.id)"
                        :disabled="savingNames.has(session.id)"
                      />
                      <button class="btn-icon" @click="saveName(session.id)" :disabled="savingNames.has(session.id)">
                        <i class="fas fa-check"></i>
                      </button>
                      <button class="btn-icon" @click="cancelEditingName(session.id)" :disabled="savingNames.has(session.id)">
                        <i class="fas fa-times"></i>
                      </button>
                    </div>

                    <!-- Compact metadata -->
                    <div class="session-metadata">
                      <span v-if="isGroupMode" class="metadata-item learner-badge" :title="t('terminalMySessions.sessionOwner')">
                        <i class="fas fa-user-graduate"></i>
                        {{ learnerName(session) }}
                      </span>
                      <span v-if="session.instance_type" class="metadata-item" :title="t('terminalMySessions.instanceType')">
                        <i class="fas fa-microchip"></i>
                        {{ getInstanceName(session.instance_type) }}
                      </span>
                      <span v-if="session.machine_size" class="metadata-item size-badge" :title="t('terminalMySessions.machineSizeLabel')">
                        <i class="fas fa-memory"></i>
                        {{ session.machine_size.toUpperCase() }}
                      </span>
                      <span
                        class="metadata-item network-badge"
                        :class="sessionHasNetwork(session) ? 'network-on' : 'network-off'"
                        :title="sessionHasNetwork(session) ? t('terminalMySessions.networkOn') : t('terminalMySessions.networkOff')"
                      >
                        <i :class="sessionHasNetwork(session) ? 'fas fa-globe' : 'fas fa-ban'"></i>
                      </span>
                      <span v-if="showsExpiry(session)" class="metadata-item" :data-test="`session-expiry-${session.session_id}`" :title="expiryTooltip(session)">
                        <i class="fas fa-clock"></i>
                        {{ formatDate(session.expires_at) }}
                      </span>
                    </div>
                  </div>

                  <div class="header-right">
                    <!-- State badge -->
                    <span :class="['status-badge', getStateBadgeClass(getEffectiveSessionState(session))]" :title="getStateLabel(getEffectiveSessionState(session))">
                      <i class="fas fa-circle"></i>
                      {{ getStateLabel(getEffectiveSessionState(session)) }}
                    </span>

                    <!-- Action buttons — hidden in class view, same reason as above. -->
                    <div v-if="!isGroupMode" class="card-actions-compact">
                      <router-link
                        class="btn-icon btn-view"
                        :to="{ name: 'TerminalSessionView', params: { sessionId: session.session_id } }"
                        :title="t('terminalMySessions.buttonViewHistory')"
                      >
                        <i class="fas fa-history"></i>
                      </router-link>
                      <button
                        class="btn-icon"
                        @click="discardTerminal(session.id)"
                        :title="t('terminalMySessions.tooltipHide')"
                      >
                        <i class="fas fa-eye-slash"></i>
                      </button>

                      <!-- Dropdown menu for additional actions -->
                      <div class="dropdown-container" :ref="(el) => dropdownRefs.set(session.id || session.session_id, el as HTMLElement)">
                        <button
                          class="btn-icon"
                          @click.stop="toggleDropdown(session.id || session.session_id)"
                          :title="t('terminalMySessions.moreActions')"
                        >
                          <i class="fas fa-ellipsis-v"></i>
                        </button>

                        <div v-if="openDropdowns.has(session.id || session.session_id)" class="dropdown-menu" @click.stop>
                          <!-- Sync session -->
                          <button
                            class="dropdown-item"
                            @click="syncSession(session.session_id); closeDropdown(session.id || session.session_id)"
                            :title="t('terminalMySessions.tooltipSync')"
                          >
                            <i class="fas fa-sync"></i>
                            <span>{{ t('terminalMySessions.buttonSyncSession') }}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- An empty class is not an empty account: no CTA to create a session,
           because the teacher's own terminal would not appear in this listing. -->
      <div v-else-if="!isLoading && isGroupMode" class="empty-section" data-testid="empty-group">
        <i class="fas fa-users fa-3x"></i>
        <h4>{{ t('terminalMySessions.noGroupSessions', { name: selectedGroupName }) }}</h4>
        <p>{{ t('terminalMySessions.noGroupSessionsDesc') }}</p>
      </div>

      <div v-else-if="!isLoading" class="empty-section" data-testid="empty-personal">
        <i class="fas fa-terminal fa-3x"></i>
        <h4>{{ t('terminalMySessions.noActiveSessions') }}</h4>
        <p>{{ t('terminalMySessions.noActiveSessionsDesc') }}</p>
        <router-link to="/terminal-creation" class="btn btn-primary">
          <i class="fas fa-plus"></i>
          {{ t('terminalMySessions.createNewSession') }}
        </router-link>
      </div>
      </template>
    </div>

    <!-- Modal pour le code iframe -->
    <BaseModal
      :visible="showIframeModal"
      :title="t('terminalMySessions.iframeCodeTitle')"
      title-icon="fas fa-code"
      size="medium"
      @close="showIframeModal = false"
    >
      <p>{{ t('terminalMySessions.iframeCodeDesc') }}</p>
      <textarea
        :value="currentIframeCode"
        readonly
        class="iframe-code"
        rows="4"
      ></textarea>

      <template #footer>
        <button class="btn btn-primary" @click="copyIframeCodeToClipboard">
          <i class="fas fa-copy"></i>
          {{ t('terminalMySessions.buttonCopyCode') }}
        </button>
        <button class="btn btn-secondary" @click="showIframeModal = false">
          <i class="fas fa-times"></i>
          {{ t('terminalMySessions.buttonClose') }}
        </button>
      </template>
    </BaseModal>

    <!-- Modal de résultats de sync -->
    <BaseModal
      :visible="showSyncModal"
      :title="t('terminalMySessions.syncResultsTitle')"
      title-icon="fas fa-sync-alt"
      size="medium"
      :show-default-footer="true"
      :confirm-text="t('terminalMySessions.buttonOK')"
      confirm-icon="fas fa-check"
      @close="showSyncModal = false"
      @confirm="showSyncModal = false"
    >
      <div v-if="syncAllResults">
        <p v-if="syncAllResults.updated_sessions > 0" class="sync-description">
          {{ t('terminalMySessions.syncDescription') }}
        </p>
        <p v-else class="sync-description">
          {{ t('terminalMySessions.syncDescriptionNoChanges') }}
        </p>

        <div class="sync-summary">
          <div class="summary-item" v-if="syncAllResults.updated_sessions > 0">
            <span class="label">{{ t('terminalMySessions.updatedOwnedSessions') }}:</span>
            <span class="value highlight-success">{{ syncAllResults.updated_sessions }}</span>
          </div>
          <div class="summary-item" v-if="syncAllResults.error_count > 0">
            <span class="label">{{ t('terminalMySessions.errors') }}:</span>
            <span class="value highlight-danger">{{ syncAllResults.error_count }}</span>
          </div>
        </div>

        <div v-if="syncAllResults.errors && syncAllResults.errors.length > 0" class="sync-errors">
          <h4>{{ t('terminalMySessions.encounterededErrors') }}</h4>
          <ul>
            <li v-for="error in syncAllResults.errors" :key="error" class="text-danger">
              {{ error }}
            </li>
          </ul>
        </div>
      </div>
    </BaseModal>

    <!-- Trash confirmation modal -->
    <BaseModal
      :visible="showDeleteConfirmModal"
      :title="t('terminalMySessions.confirmDeleteTitle')"
      title-icon="fas fa-trash"
      size="small"
      @close="cancelDeleteSession"
    >
      <p>{{ t('terminalMySessions.confirmDeleteBody') }}</p>
      <div class="alert alert-danger delete-warning" data-testid="delete-warning">
        <i class="fas fa-exclamation-triangle"></i>
        <span>{{ t('terminalMySessions.confirmDeleteWarning') }}</span>
      </div>

      <template #footer>
        <button
          class="btn btn-danger"
          data-testid="confirm-delete-cta"
          @click="confirmDeleteSession"
          :disabled="!!deleteInProgress"
        >
          <i class="fas fa-trash"></i>
          {{ t('terminalMySessions.confirmDeleteConfirmCta') }}
        </button>
        <button
          class="btn btn-secondary"
          data-testid="cancel-delete-cta"
          @click="cancelDeleteSession"
          :disabled="!!deleteInProgress"
        >
          <i class="fas fa-times"></i>
          {{ t('terminalMySessions.confirmDeleteCancelCta') }}
        </button>
      </template>
    </BaseModal>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { useVisiblePolling } from '../../composables/useVisiblePolling'
import axios from 'axios'
import { terminalService } from '../../services/domain/terminal'
import { useNotification } from '../../composables/useNotification'
import { useTranslations } from '../../composables/useTranslations'
import { useFormatters } from '../../composables/useFormatters'
import { useFeatureFlags } from '../../composables/useFeatureFlags'
import { useClassGroupsStore } from '../../stores/classGroups'
import { useGroupMemberNames } from '../../composables/useGroupMemberNames'
import { extractErrorMessage } from '../../utils/formatters'
import { useResumeRejection } from '../../composables/useResumeRejection'
import { getEffectiveSessionState, sessionHasNetwork, type EffectiveSessionState, type SessionLifecycleFields } from '../../utils/sessionState'
import { labMachineWindowLabel, terminalWindowUrl, TERMINAL_WINDOW_FEATURES } from '../../composables/useTerminalPopout'
import { describeRun } from '../../services/domain/terminal/runDescriptor'
import type { RunDescriptorFields } from '../../types/runRuntime'
import { groupLabRunTerminals, terminalTitle } from '../../utils/labRun'
import { sizeSummary } from '../../utils/labNetwork'
import { scenarioSessionService, type MyScenarioSession } from '../../services/domain/scenario'
import LabRunActions from '../Terminal/LabRunActions.vue'

const { showConfirm, showError } = useNotification()

// A console behind ocf-core's proxy opens in any tab, and can be shared and
// synced; one in its run's page lives there only.
function consoleOpensAnywhere(session: RunDescriptorFields & { session_id: string }): boolean {
  return describeRun(session.session_id, session).console.kind === 'proxied'
}
const { handleResumeRejection } = useResumeRejection()
const { formatDateTime: formatDateTimeTz } = useFormatters()
const { isEnabled } = useFeatureFlags()
const groupStore = useClassGroupsStore()
const { loadRoster, nameFor } = useGroupMemberNames()
const { t } = useTranslations({
  en: {
    terminalMySessions: {
      title: 'Terminal Sessions',
      lastSync: 'Last sync',
      activeSessions: 'Active Sessions',
      inactiveSessions: 'Inactive Sessions',
      buttonSync: 'Sync All',
      buttonSyncing: 'Syncing...',
      buttonRefresh: 'Refresh',
      buttonNewSession: 'New Session',
      buttonHideAllInactive: 'Hide All Inactive',
      buttonShowHidden: 'Show Hidden',
      filterByGroup: 'Filter by group',
      allGroups: 'My sessions',
      viewingClass: 'Class: {name}',
      classReadOnly: 'Read-only view of your learners’ sessions.',
      superviseClass: 'Supervise live sessions',
      backToMySessions: 'Back to my sessions',
      sessionOwner: 'Learner',
      tooltipOwnSessionsOnly: 'This only applies to your own sessions.',
      groupForbiddenTitle: 'Class sessions unavailable',
      groupForbiddenBody: 'You are not a manager of this class. Ask its owner to give you the manager role to see its learners’ sessions.',
      noGroupSessions: 'No sessions in {name}',
      noGroupSessionsDesc: 'No learner of this class has started a terminal yet.',
      loadingSessions: 'Loading sessions...',
      errorRetry: 'Retry',
      errorHidingActive: 'Cannot hide active terminals. Please stop the terminal first.',
      errorHidingPermission: 'You do not have permission to hide this terminal.',
      synchronized: 'Synchronized',
      upToDate: 'Up to date',
      terminalId: 'Terminal ID',
      sessionId: 'Session ID',
      createdAt: 'Created on',
      expiresAt: 'Expires on',
      autoStopsAt: 'Auto-stops on',
      userId: 'User',
      instanceType: 'Instance type',
      labMachines: 'The lab\'s machines: the lab\'s actions act on all of them',
      openMachineConsole: 'Open the console of {name}',
      labMachineCount: '{n} machines',
      machineSizeLabel: 'Size',
      networkOn: 'Internet access: on',
      networkOff: 'Internet access: off',
      lastSynchronization: 'Last synchronization',
      previousStatus: 'Previous status',
      currentStatus: 'Current status',
      syncTime: 'Sync time',
      terminalAccess: 'Terminal Access',
      copyLink: 'Copy link',
      buttonOpen: 'Open in popup',
      buttonOpenInPage: 'Open in page',
      buttonViewHistory: 'View session details',
      buttonHide: 'Hide',
      buttonShow: 'Show',
      preview: 'Preview',
      iframePreviewInfo: 'Embeddable terminal preview - Size: 100% x 300px',
      buttonSyncSession: 'Sync',
      buttonStart: 'Start',
      buttonStop: 'Stop',
      buttonDelete: 'Delete',
      buttonHideSession: 'Hide',
      tooltipStart: 'Resume this session (disk and history kept; needs free quota)',
      quotaFree: 'Not using quota',
      quotaFreeTooltip: 'Paused: the disk is kept, but no CPU or RAM is taken from your quota. Resuming needs free quota.',
      tooltipStop: 'Stop this session (preserves disk so you can resume later)',
      tooltipStopEphemeral: 'Persistence is not enabled for this terminal — use Destroy (trash) to terminate it.',
      tooltipDelete: 'Delete this session permanently',
      tooltipSync: 'Sync this session with the Terminal Trainer API',
      tooltipSyncAll: 'Sync all sessions with the Terminal Trainer API',
      tooltipHide: 'Hide this inactive session',
      tooltipHideAll: 'Hide all inactive sessions',
      stoppingInProgress: 'Stopping…',
      startingInProgress: 'Starting…',
      stateRunning: 'Running',
      stateStopped: 'Stopped',
      stateDeleted: 'Deleted',
      idleUntilCountdown: 'Auto-deletes in {duration}',
      idleUntilOverdue: 'Deletion imminent',
      durationDays: '{n}d {h}h',
      durationHours: '{h}h {m}min',
      durationMinutes: '{m}min',
      durationSoon: 'less than a minute',
      confirmDeleteTitle: 'Delete this session?',
      confirmDeleteBody: 'This will permanently delete the terminal session.',
      confirmDeleteWarning: 'The disk and command history will be lost and cannot be recovered.',
      confirmDeleteConfirmCta: 'Delete permanently',
      confirmDeleteCancelCta: 'Cancel',
      errorStarting: 'Error starting the session',
      errorDeleting: 'Error deleting the session',
      stopFailed: 'Stop failed',
      startFailed: 'Resume failed',
      deleteFailed: 'Delete failed',
      noActiveSessions: 'No active sessions',
      noActiveSessionsDesc: 'You have no active terminal sessions at the moment.',
      createNewSession: 'Create a new session',
      iframeCodeTitle: 'iframe integration code',
      iframeCodeDesc: 'Copy this code to embed the terminal in your page:',
      buttonCopyCode: 'Copy code',
      buttonClose: 'Close',
      syncResultsTitle: 'Synchronization Complete',
      syncDescription: 'Some owned sessions have been updated with their latest status from the server.',
      syncDescriptionNoChanges: 'All owned sessions are already up to date. No changes detected.',
      updatedOwnedSessions: 'Owned sessions updated',
      updatedSessions: 'Sessions updated',
      errors: 'Errors',
      encounterededErrors: 'Encountered errors:',
      buttonOK: 'OK',
      confirmHide: 'Are you sure you want to hide this inactive session?',
      confirmHideTitle: 'Hide session',
      confirmHideAll: 'Are you sure you want to hide all inactive sessions ({count}) ?',
      confirmHideAllTitle: 'Hide all inactive sessions',
      errorHiding: 'Error hiding the terminal',
      errorHidingAll: 'Error hiding inactive terminals',
      errorLoading: 'Error loading sessions',
      errorStopping: 'Error stopping the session',
      moreActions: 'More actions',
      copied: 'Copied!',
      copiedIframe: 'Iframe code copied!',
      copyIframeCode: 'Copy iframe code',
      statusActive: 'Active',
      statusStopped: 'Terminated',
      statusExpired: 'Expired',
      statusTerminated: 'Terminated',
      statusPending: 'Pending',
      statusStarting: 'Starting',
      statusSystemLimit: 'Limit reached',
      statusUnknown: 'Unknown'
    }
  },
  fr: {
    terminalMySessions: {
      title: 'Sessions Terminal',
      lastSync: 'Dernière sync',
      activeSessions: 'Sessions Actives',
      inactiveSessions: 'Sessions Inactives',
      buttonSync: 'Tout synchroniser',
      buttonSyncing: 'Synchronisation...',
      buttonRefresh: 'Actualiser',
      buttonNewSession: 'Nouvelle Session',
      buttonHideAllInactive: 'Masquer toutes les inactives',
      buttonShowHidden: 'Afficher les masquées',
      filterByGroup: 'Filtrer par groupe',
      allGroups: 'Mes sessions',
      viewingClass: 'Classe : {name}',
      classReadOnly: 'Vue en lecture seule des sessions de vos apprenants.',
      superviseClass: 'Superviser en direct',
      backToMySessions: 'Revenir à mes sessions',
      sessionOwner: 'Apprenant',
      tooltipOwnSessionsOnly: 'Cette action ne concerne que vos propres sessions.',
      groupForbiddenTitle: 'Sessions de la classe indisponibles',
      groupForbiddenBody: 'Vous n\'êtes pas gestionnaire de cette classe. Demandez à son propriétaire de vous attribuer le rôle gestionnaire pour voir les sessions de ses apprenants.',
      noGroupSessions: 'Aucune session dans {name}',
      noGroupSessionsDesc: 'Aucun apprenant de cette classe n\'a encore démarré de terminal.',
      loadingSessions: 'Chargement des sessions...',
      errorRetry: 'Réessayer',
      errorHidingActive: 'Impossible de masquer un terminal actif. Veuillez d\'abord l\'arrêter.',
      errorHidingPermission: 'Vous n\'avez pas la permission de masquer ce terminal.',
      synchronized: 'Synchronisé',
      upToDate: 'À jour',
      terminalId: 'Terminal ID',
      sessionId: 'Session ID',
      createdAt: 'Créée le',
      expiresAt: 'Expire le',
      autoStopsAt: 'Arrêt automatique le',
      userId: 'Utilisateur',
      instanceType: 'Type d\'instance',
      labMachines: 'Les machines du lab : les actions du lab s\'appliquent à toutes',
      openMachineConsole: 'Ouvrir la console de {name}',
      labMachineCount: '{n} machines',
      machineSizeLabel: 'Taille',
      networkOn: 'Accès internet : activé',
      networkOff: 'Accès internet : désactivé',
      lastSynchronization: 'Dernière synchronisation',
      previousStatus: 'Statut précédent',
      currentStatus: 'Statut actuel',
      syncTime: 'Heure de sync',
      terminalAccess: 'Accès Terminal',
      copyLink: 'Copier le lien',
      buttonOpen: 'Ouvrir dans un popup',
      buttonOpenInPage: 'Ouvrir dans la page',
      buttonViewHistory: 'Voir les details de la session',
      buttonHide: 'Masquer',
      buttonShow: 'Aperçu',
      preview: 'Aperçu',
      iframePreviewInfo: 'Aperçu du terminal intégrable - Taille: 100% x 300px',
      buttonSyncSession: 'Sync',
      buttonStart: 'Démarrer',
      buttonStop: 'Arrêter',
      buttonDelete: 'Supprimer',
      buttonHideSession: 'Masquer',
      tooltipStart: 'Reprendre cette session (disque et historique conservés ; demande du quota libre)',
      quotaFree: 'Hors quota',
      quotaFreeTooltip: 'En pause : le disque est conservé, mais aucun CPU ni RAM n\'est pris sur votre quota. La reprise demande du quota libre.',
      tooltipStop: 'Arrêter cette session (conserve le disque pour reprise ultérieure)',
      tooltipStopEphemeral: 'La persistance n\'est pas activée pour ce terminal — utilisez Détruire (corbeille) pour le terminer.',
      tooltipDelete: 'Supprimer définitivement cette session',
      tooltipSync: 'Synchroniser cette session avec l\'API Terminal Trainer',
      tooltipSyncAll: 'Synchroniser toutes les sessions avec l\'API Terminal Trainer',
      tooltipHide: 'Masquer cette session inactive',
      tooltipHideAll: 'Masquer toutes les sessions inactives',
      stoppingInProgress: 'Arrêt en cours…',
      startingInProgress: 'Démarrage en cours…',
      stateRunning: 'En cours',
      stateStopped: 'Arrêté',
      stateDeleted: 'Supprimé',
      idleUntilCountdown: 'Suppression automatique dans {duration}',
      idleUntilOverdue: 'Suppression imminente',
      durationDays: '{n}j {h}h',
      durationHours: '{h}h {m}min',
      durationMinutes: '{m}min',
      durationSoon: 'moins d\'une minute',
      confirmDeleteTitle: 'Supprimer cette session ?',
      confirmDeleteBody: 'Cette action supprimera définitivement la session terminal.',
      confirmDeleteWarning: 'Le disque et l\'historique des commandes seront perdus et ne pourront pas être récupérés.',
      confirmDeleteConfirmCta: 'Supprimer définitivement',
      confirmDeleteCancelCta: 'Annuler',
      errorStarting: 'Erreur lors du démarrage de la session',
      errorDeleting: 'Erreur lors de la suppression de la session',
      stopFailed: 'Échec de la mise en pause',
      startFailed: 'Échec de la reprise',
      deleteFailed: 'Échec de la suppression',
      noActiveSessions: 'Aucune session active',
      noActiveSessionsDesc: 'Vous n\'avez aucune session terminal active pour le moment.',
      createNewSession: 'Créer une nouvelle session',
      iframeCodeTitle: 'Code d\'intégration iframe',
      iframeCodeDesc: 'Copiez ce code pour intégrer le terminal dans votre page :',
      buttonCopyCode: 'Copier le code',
      buttonClose: 'Fermer',
      syncResultsTitle: 'Synchronisation terminée',
      syncDescription: 'Certaines sessions possédées ont été mises à jour avec leur dernier statut depuis le serveur.',
      syncDescriptionNoChanges: 'Toutes les sessions possédées sont déjà à jour. Aucun changement détecté.',
      updatedOwnedSessions: 'Sessions possédées mises à jour',
      updatedSessions: 'Sessions mises à jour',
      errors: 'Erreurs',
      encounterededErrors: 'Erreurs rencontrées:',
      buttonOK: 'OK',
      confirmHide: 'Êtes-vous sûr de vouloir masquer cette session inactive\u00A0?',
      confirmHideTitle: 'Masquer la session',
      confirmHideAll: 'Êtes-vous sûr de vouloir masquer toutes les sessions inactives ({count})\u00A0?',
      confirmHideAllTitle: 'Masquer toutes les sessions inactives',
      errorHiding: 'Erreur lors du masquage du terminal',
      errorHidingAll: 'Erreur lors du masquage des terminaux inactifs',
      errorLoading: 'Erreur lors du chargement des sessions',
      errorStopping: 'Erreur lors de l\'arrêt de la session',
      moreActions: 'Plus d\'actions',
      copied: 'Copié !',
      copiedIframe: 'Code iframe copié !',
      copyIframeCode: 'Copier le code iframe',
      statusActive: 'Actif',
      statusStopped: 'Terminé',
      statusExpired: 'Expiré',
      statusTerminated: 'Terminé',
      statusPending: 'En attente',
      statusStarting: 'Démarrage',
      statusSystemLimit: 'Limite atteinte',
      statusUnknown: 'Inconnu'
    }
  }
})

// Import dynamique des composants
import BaseModal from '../Modals/BaseModal.vue'
import ErrorAlert from '../UI/ErrorAlert.vue'

const sessions = ref([])
const isLoading = ref(false)
const error = ref('')
const showHiddenTerminals = ref(false)
const showInactiveSessions = ref(false)
const selectedGroupFilter = ref<string>('all')
// Set when the backend refuses the class listing (403): the caller manages no
// such group. Distinct from `error`, because retrying changes nothing.
const groupAccessDenied = ref(false)

// États pour les fonctionnalités iframe
const showPreviews = ref(new Set())
const copiedSessions = ref(new Set())
const copiedIframes = ref(new Set())
const showIframeModal = ref(false)
const currentIframeCode = ref('')

const isSyncing = ref(false)
const lastSyncTime = ref(null)
const syncResults = ref(new Map())
const showSyncModal = ref(false)
const syncAllResults = ref(null)

const instanceTypes = ref([])

// États pour l'édition des noms
const editingNames = ref(new Map<string, { value: string }>())
const savingNames = ref(new Set<string>())

// États pour les dropdowns
const openDropdowns = ref(new Set<string>())
const dropdownRefs = ref(new Map<string, HTMLElement>())

// Per-session transition state ('starting' | 'stopping' | null)
const transitioning = ref<Record<string, 'starting' | 'stopping' | null>>({})

// Trash confirmation modal state
const showDeleteConfirmModal = ref(false)
const sessionPendingDelete = ref<string | null>(null)
const deleteInProgress = ref(false)

// Tick to refresh the auto-delete countdown every minute
const countdownTick = ref(0)

// Helper: an "inactive" terminal (in the listing sense) is one that is deleted/gone
function isTerminalInactive(session: any): boolean {
  return getEffectiveSessionState(session) === 'deleted'
}

// SSOT for the persistent-vs-ephemeral gate. Mirrors the backend
// `persistence_mode` field returned by GET /terminals/user-sessions
// (set at launch time by TerminalStarter's persistence-toggle, gated on
// the plan's data_persistence_enabled). Defaults to false when the field
// is absent so we fail-safe to "ephemeral" semantics — Stop is disabled
// and the user is steered toward Destroy.
function isSessionPersistent(session: any): boolean {
  return session?.persistence_mode === 'persistent'
}

// Computed property for all sessions
const allSessions = computed(() => groupLabRunTerminals(sessions.value))

// Computed property to count only active sessions
const activeSessionsCount = computed(() => {
  return allSessions.value.filter(session => !isTerminalInactive(session)).length
})

// Computed property to count all inactive sessions (owned + shared)
const inactiveSessionsCount = computed(() => {
  return allSessions.value.filter(session => isTerminalInactive(session)).length
})

// Feature flag check for group filtering
const canFilterByGroups = computed(() => isEnabled('class_groups'))

/**
 * Class view: the listing shows a group's members' sessions instead of the
 * caller's own. Single source of the mode — the request parameter, the learner
 * labels and the removal of the owner-only controls all read this.
 */
const isGroupMode = computed(() => canFilterByGroups.value && selectedGroupFilter.value !== 'all')

const selectedGroupName = computed(() => {
  const group = groupStore.entities.find((g: any) => g.id === selectedGroupFilter.value)
  return group?.display_name || group?.name || ''
})

function learnerName(session: any): string {
  return nameFor(session.user_id)
}

function clearGroupFilter() {
  selectedGroupFilter.value = 'all'
}

// Computed property to sort sessions with active ones at the top
const sortedSessions = computed(() => {
  return [...allSessions.value].sort((a, b) => {
    const aActive = !isTerminalInactive(a)
    const bActive = !isTerminalInactive(b)

    // Active sessions first
    if (aActive && !bActive) return -1
    if (!aActive && bActive) return 1

    // Within the same status group, sort by creation date (most recent first)
    const aDate = new Date(a.created_at || 0).getTime()
    const bDate = new Date(b.created_at || 0).getTime()
    return bDate - aDate
  })
})

// Split sorted sessions: running + stopped go in "active list"; deleted goes in "inactive list"
const activeSessions = computed(() =>
  sortedSessions.value.filter(s => !isTerminalInactive(s))
)
const inactiveSessions = computed(() =>
  sortedSessions.value.filter(s => isTerminalInactive(s))
)

// Watch for toggle changes to reload sessions
watch(showHiddenTerminals, () => {
  loadSessions()
})

// Watch for group filter changes to reload sessions (backend filtering).
// The roster load runs alongside, not before: names are decoration, and the
// listing must not wait on them.
watch(selectedGroupFilter, () => {
  groupAccessDenied.value = false
  loadRoster(isGroupMode.value ? selectedGroupFilter.value : null)
  loadSessions()
})

// Dropdown management functions
function toggleDropdown(sessionId: string) {
  if (openDropdowns.value.has(sessionId)) {
    openDropdowns.value.delete(sessionId)
  } else {
    // Close all other dropdowns
    openDropdowns.value.clear()
    openDropdowns.value.add(sessionId)
  }
}

function closeDropdown(sessionId: string) {
  openDropdowns.value.delete(sessionId)
}

function handleClickOutside(event: MouseEvent) {
  const target = event.target as HTMLElement
  let clickedInside = false

  // Check if click was inside any dropdown
  dropdownRefs.value.forEach((ref) => {
    if (ref && ref.contains(target)) {
      clickedInside = true
    }
  })

  if (!clickedInside) {
    openDropdowns.value.clear()
  }
}

// Rafraîchir les sessions toutes les 30 secondes et vérifier les expirations
useVisiblePolling(() => {
  // A refused class listing stays refused until the filter changes; polling it
  // only produces 403s. The expiry sync is self-scoped by nature, so it is
  // skipped whenever the listing on screen is somebody else's.
  if (groupAccessDenied.value) return
  if (!isGroupMode.value) checkExpiredSessions()
  loadSessions()
}, 30000)

onMounted(() => {
  // Add click outside listener for dropdowns
  document.addEventListener('click', handleClickOutside)

  loadSessions()
  loadDistributions()

  // Load groups if feature flag is enabled
  if (canFilterByGroups.value) {
    groupStore.loadEntities()
  }

  // Refresh the auto-delete countdown displays once per minute
  const countdownInterval = setInterval(() => {
    countdownTick.value++
  }, 60_000)

  // Cleanup on unmount
  onUnmounted(() => {
    clearInterval(countdownInterval)
    document.removeEventListener('click', handleClickOutside)
  })
})

// The caller's lab runs, joined to the list's lab entries: one read for all of them.
const myRuns = ref<MyScenarioSession[]>([])

// A class view lists learners' terminals, whose runs are not the caller's.
async function loadMyRuns(): Promise<MyScenarioSession[]> {
  if (isGroupMode.value) return []
  try {
    return await scenarioSessionService.getMyScenarioSessions()
  } catch {
    return []
  }
}

// A run names its main terminal, which may be any machine of the entry.
function runOf(entry: { lab_terminals?: { session_id: string }[] }) {
  return myRuns.value.find(run => entry.lab_terminals?.some(terminal => terminal.session_id === run.terminal_session_id))
}

async function loadSessions() {
  if (isLoading.value) return

  isLoading.value = true
  error.value = ''

  try {
    // Build query parameters
    const params: any = {}

    // Include hidden terminals if toggle is on
    if (showHiddenTerminals.value) {
      params.include_hidden = true
    }

    // Widen the listing to a class the caller manages (ocf-core!355). Without
    // it the route stays self-scoped.
    if (isGroupMode.value) {
      params.group_id = selectedGroupFilter.value
    }

    const [response, runs] = await Promise.all([
      axios.get('/terminals/user-sessions', { params }),
      loadMyRuns()
    ])
    sessions.value = response.data || []
    myRuns.value = runs
    groupAccessDenied.value = false
  } catch (err: any) {
    console.error('Erreur lors du chargement des sessions:', err)
    sessions.value = []
    // 403 on the class listing means "not a manager of this group" — a standing
    // condition, not a transient failure. It gets its own panel; the retryable
    // alert would only invite a retry that fails identically.
    if (isGroupMode.value && err.response?.status === 403) {
      groupAccessDenied.value = true
      error.value = ''
    } else {
      error.value = err.response?.data?.error_message || t('terminalMySessions.errorLoading')
    }
  } finally {
    isLoading.value = false
  }
}

async function handleStopSession(sessionId: string) {
  if (!sessionId) {
    console.error('Session ID manquant')
    return
  }

  transitioning.value = { ...transitioning.value, [sessionId]: 'stopping' }
  try {
    // Service throws on non-2xx (axios default). Only on success do we refresh
    // local state from the server so the UI reflects truth.
    await terminalService.stopSession(sessionId)
    await loadSessions()
  } catch (err: any) {
    console.error('Erreur lors de l\'arrêt:', err)
    const message = err.response?.data?.error_message || t('terminalMySessions.stopFailed')
    showError(message, t('terminalMySessions.stopFailed'))
    // Do NOT mutate the local session state here — the row stays as it was.
    // On 409 (conflict), backend reality may have drifted; refetch so the UI
    // catches up (e.g., another tab already stopped/started this session).
    if (err.response?.status === 409) {
      await loadSessions()
    }
  } finally {
    const next = { ...transitioning.value }
    delete next[sessionId]
    transitioning.value = next
  }
}

async function handleStartSession(sessionId: string) {
  if (!sessionId) {
    console.error('Session ID manquant')
    return
  }

  transitioning.value = { ...transitioning.value, [sessionId]: 'starting' }
  try {
    // Service throws on non-2xx (axios default). Only on success do we refresh
    // local state from the server so the UI reflects truth.
    await terminalService.startSession(sessionId)
    await loadSessions()
  } catch (err: any) {
    console.error('Erreur lors du démarrage:', err)
    await handleResumeRejection(err, {
      organizationId: sessions.value.find((s: any) => s.session_id === sessionId)?.organization_id,
      fallbackMessage: t('terminalMySessions.startFailed'),
      title: t('terminalMySessions.startFailed')
    })
    // Do NOT mutate the local session state here — the row stays as it was.
    // On 409, refetch to catch up to backend reality.
    if (err.response?.status === 409) {
      await loadSessions()
    }
  } finally {
    const next = { ...transitioning.value }
    delete next[sessionId]
    transitioning.value = next
  }
}

function askDeleteSession(sessionId: string) {
  sessionPendingDelete.value = sessionId
  showDeleteConfirmModal.value = true
}

function cancelDeleteSession() {
  if (deleteInProgress.value) return
  showDeleteConfirmModal.value = false
  sessionPendingDelete.value = null
}

async function confirmDeleteSession() {
  const sessionId = sessionPendingDelete.value
  if (!sessionId) return

  deleteInProgress.value = true
  try {
    // Service throws on non-2xx. Only flip local state and dismiss the modal
    // after a confirmed success.
    await terminalService.deleteSession(sessionId)
    showDeleteConfirmModal.value = false
    sessionPendingDelete.value = null
    await loadSessions()
  } catch (err: any) {
    console.error('Erreur lors de la suppression:', err)
    const message = err.response?.data?.error_message || t('terminalMySessions.deleteFailed')
    showError(message, t('terminalMySessions.deleteFailed'))
    // Do NOT mutate local state and do NOT close the modal — leave the user
    // to either retry or cancel. On 409, refetch in case backend state shifted.
    if (err.response?.status === 409) {
      await loadSessions()
    }
  } finally {
    deleteInProgress.value = false
  }
}

function transitioningLabel(session: any): string | null {
  const t1 = transitioning.value[session.session_id]
  if (t1 === 'stopping') return t('terminalMySessions.stoppingInProgress')
  if (t1 === 'starting') return t('terminalMySessions.startingInProgress')
  return null
}

/**
 * State badge CSS class.
 * - running -> green
 * - stopped -> amber/warning
 * - deleted -> muted/gray
 */
// The clock date only means something while the machine is up: at that time
// an ephemeral session is destroyed, a persistent one is put to sleep. Once
// stopped or deleted the date is history and would read as a future event.
function showsExpiry(session: SessionLifecycleFields): boolean {
  return !!session.expires_at && getEffectiveSessionState(session) === 'running'
}

function expiryTooltip(session: { persistence_mode?: string }): string {
  return session.persistence_mode === 'persistent'
    ? t('terminalMySessions.autoStopsAt')
    : t('terminalMySessions.expiresAt')
}

function getStateBadgeClass(state: EffectiveSessionState): string {
  switch (state) {
    case 'running': return 'text-success'
    case 'stopped': return 'text-warning'
    case 'deleted': return 'text-muted'
    default: return 'text-muted'
  }
}

function getStateLabel(state: EffectiveSessionState): string {
  switch (state) {
    case 'running': return t('terminalMySessions.stateRunning')
    case 'stopped': return t('terminalMySessions.stateStopped')
    case 'deleted': return t('terminalMySessions.stateDeleted')
    default: return t('terminalMySessions.statusUnknown')
  }
}

/**
 * Format the time remaining until idle_until as a short, human-readable duration.
 * Reads `countdownTick` so the displayed value refreshes when the tick advances.
 */
// idleCountdownLabel renders the full auto-delete label for a stopped
// session. An overdue deadline (cleanup pending or sync lag) gets its own
// copy: wrapping a clamped "less than a minute" forever reads as a frozen
// promise the system never keeps.
function idleCountdownLabel(idleUntil: string): string {
  // Read the tick so this string re-evaluates each minute.
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  countdownTick.value
  const target = new Date(idleUntil).getTime()
  if (!Number.isNaN(target) && target - Date.now() <= 0) {
    return t('terminalMySessions.idleUntilOverdue')
  }
  return t('terminalMySessions.idleUntilCountdown', { duration: formatTimeRemaining(idleUntil) })
}

function formatTimeRemaining(idleUntil: string): string {
  // Read the tick so this string re-evaluates each minute.
  // eslint-disable-next-line @typescript-eslint/no-unused-expressions
  countdownTick.value
  if (!idleUntil) return ''
  const target = new Date(idleUntil).getTime()
  if (Number.isNaN(target)) return ''
  const diffMs = target - Date.now()
  if (diffMs <= 60_000) return t('terminalMySessions.durationSoon')
  const totalMinutes = Math.floor(diffMs / 60_000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const minutes = totalMinutes % 60
  if (days > 0) return t('terminalMySessions.durationDays', { n: days, h: hours })
  if (hours > 0) return t('terminalMySessions.durationHours', { h: hours, m: minutes })
  return t('terminalMySessions.durationMinutes', { m: minutes })
}

function formatDate(dateString: string) {
  if (!dateString) return '-'
  return formatDateTimeTz(dateString)
}

function getTerminalUrl(sessionId: string) {
  return terminalWindowUrl(sessionId)
}

function openTerminalInNewTab(sessionId: string) {
  window.open(getTerminalUrl(sessionId), '_blank', TERMINAL_WINDOW_FEATURES)
}

// The window is named after the machine: every machine of the lab would otherwise look the same.
function openLabMachineConsole(machine: { session_id: string, lab_machine: string, name?: string }) {
  const label = labMachineWindowLabel(machine.lab_machine, terminalTitle(machine))
  window.open(terminalWindowUrl(machine.session_id, false, label), '_blank', TERMINAL_WINDOW_FEATURES)
}

async function copyUrlToClipboard(sessionId: string) {
  try {
    const url = getTerminalUrl(sessionId)
    await navigator.clipboard.writeText(url)

    copiedSessions.value.add(sessionId)
    setTimeout(() => {
      copiedSessions.value.delete(sessionId)
    }, 2000)
  } catch (err) {
    console.error('Erreur lors de la copie:', err)
    fallbackCopyTextToClipboard(getTerminalUrl(sessionId))
  }
}

// Function temporarily unused but may be needed for future iframe preview feature
// @ts-expect-error - Function reserved for future iframe preview feature
function toggleIframePreview(sessionId: string) {
  if (showPreviews.value.has(sessionId)) {
    showPreviews.value.delete(sessionId)
  } else {
    showPreviews.value.add(sessionId)
  }
}

function copyIframeCode(sessionId: string) {
  const url = getTerminalUrl(sessionId)
  currentIframeCode.value = `<iframe src="${url}" width="100%" height="600" frameborder="0" title="Terminal Labinux"></iframe>`

  copyIframeCodeToClipboard()

  copiedIframes.value.add(sessionId)
  setTimeout(() => {
    copiedIframes.value.delete(sessionId)
  }, 2000)
}

async function copyIframeCodeToClipboard() {
  try {
    await navigator.clipboard.writeText(currentIframeCode.value)
  } catch (err) {
    console.error('Erreur lors de la copie:', err)
    fallbackCopyTextToClipboard(currentIframeCode.value)
  }
}

function fallbackCopyTextToClipboard(text: string) {
  const textArea = document.createElement('textarea')
  textArea.value = text
  document.body.appendChild(textArea)
  textArea.focus()
  textArea.select()
  try {
    document.execCommand('copy')
  } catch (err) {
    console.error('Fallback: Could not copy text: ', err)
  }
  document.body.removeChild(textArea)
}

// Synchroniser une session spécifique
async function syncSession(sessionId: string) {
  try {
    const response = await axios.post(`/terminals/${sessionId}/sync`)

    syncResults.value.set(sessionId, {
      ...response.data,
      timestamp: new Date()
    })

    await loadSessions()

    return response.data
  } catch (err: any) {
    console.error('Erreur lors de la synchronisation:', err)
    error.value = extractErrorMessage(err, 'Erreur lors de la synchronisation')
    throw err
  }
}

// Synchroniser toutes les sessions
async function syncAllSessions() {
  isSyncing.value = true
  try {
    const response = await axios.post('/terminals/sync-all')

    syncAllResults.value = response.data
    lastSyncTime.value = new Date()

    await loadSessions()

    showSyncModal.value = true

    return response.data
  } catch (err: any) {
    console.error('Erreur lors de la synchronisation globale:', err)
    error.value = extractErrorMessage(err, 'Erreur lors de la synchronisation globale')
    throw err
  } finally {
    isSyncing.value = false
  }
}

// Vérifier et synchroniser automatiquement les sessions expirées
async function checkExpiredSessions() {
  if (isSyncing.value || isLoading.value) return

  const now = new Date()
  const expiredSessions = sessions.value.filter(session => {
    // Skip already inactive sessions
    if (isTerminalInactive(session)) return false

    // Check if session has an expiration date
    if (!session.expires_at) return false

    try {
      const expiresAt = new Date(session.expires_at)
      // Check if expired (with 1 minute buffer to avoid timing issues)
      return expiresAt <= now
    } catch (e) {
      return false
    }
  })

  if (expiredSessions.length > 0) {
    // Sync each expired session silently
    for (const session of expiredSessions) {
      try {
        await syncSession(session.session_id)
      } catch (err) {
        console.error(`Failed to auto-sync session ${session.session_id}:`, err)
      }
    }
  }
}

// Utilitaires pour l'affichage
// Function temporarily unused but may be needed for sync results display
// @ts-expect-error - Function reserved for future sync results display
function getSyncResultForSession(sessionId: string) {
  return syncResults.value.get(sessionId)
}

function formatSyncTime(time: Date | string) {
  if (!time) return ''
  return formatDateTimeTz(time.toString())
}

async function loadDistributions() {
  try {
    instanceTypes.value = await terminalService.getDistributions()
  } catch (error) {
    console.error('Failed to load distributions:', error)
  }
}

function getInstanceName(prefix: string) {
  if (!prefix || !instanceTypes.value.length) {
    return prefix || 'Unknown'
  }
  const instance = instanceTypes.value.find((d: any) => d.prefix === prefix)
  return instance ? instance.name : prefix
}

// Fonctions pour gérer les noms de terminaux
function getTerminalDisplayName(session: any): string {
  if (session.name && session.name.trim()) {
    return terminalTitle(session)
  }
  // Fallback: show "Terminal {prefix}" using first 8 chars of session_id
  const prefix = session.session_id ? session.session_id.substring(0, 8) : 'unknown'
  return `Terminal ${prefix}`
}

// Renaming PATCHes the terminal, which only its owner may do.
// A lab run is named after its lab.
function canEditName(session: any): boolean {
  return !isGroupMode.value && !session.lab_terminals
}

function startEditingName(terminalId: string, currentName: string | undefined) {
  editingNames.value.set(terminalId, { value: currentName || '' })
}

function cancelEditingName(terminalId: string) {
  editingNames.value.delete(terminalId)
}

async function saveName(terminalId: string) {
  const editData = editingNames.value.get(terminalId)
  if (!editData) return

  const newName = editData.value.trim()

  // Find the session to update
  const ownedIndex = sessions.value.findIndex(s => s.id === terminalId)
  const previousName = ownedIndex !== -1 ? sessions.value[ownedIndex].name : undefined

  // Optimistic update - create new objects to trigger reactivity
  if (ownedIndex !== -1) {
    sessions.value[ownedIndex] = {
      ...sessions.value[ownedIndex],
      name: newName
    }
  }

  savingNames.value.add(terminalId)

  try {
    const response = await axios.patch(`/terminals/${terminalId}`, { name: newName })

    // Update with server response to ensure consistency
    if (response.data && response.data.name !== undefined && ownedIndex !== -1) {
      sessions.value[ownedIndex] = {
        ...sessions.value[ownedIndex],
        name: response.data.name
      }
    }

    editingNames.value.delete(terminalId)
  } catch (err: any) {
    console.error('Erreur lors de la mise à jour du nom:', err)
    error.value = extractErrorMessage(err, 'Erreur lors de la mise à jour du nom')

    // Rollback on error - restore previous state
    if (ownedIndex !== -1) {
      sessions.value[ownedIndex] = {
        ...sessions.value[ownedIndex],
        name: previousName
      }
    }
  } finally {
    savingNames.value.delete(terminalId)
  }
}

async function discardTerminal(terminalId: string) {
  // Find the terminal in owned sessions to check its status
  const terminal = sessions.value.find(s => s.id === terminalId)

  // Prevent hiding still-running terminals (works with both new state and legacy status)
  if (terminal && getEffectiveSessionState(terminal) === 'running') {
    error.value = t('terminalMySessions.errorHidingActive')
    return
  }

  const confirmed = await showConfirm(
    t('terminalMySessions.confirmHide'),
    t('terminalMySessions.confirmHideTitle')
  )
  if (!confirmed) {
    return
  }

  try {
    await axios.post(`/terminals/${terminalId}/hide`)
    await loadSessions()
  } catch (err: any) {
    console.error('Erreur lors du masquage du terminal:', err)

    if (err.response?.status === 400) {
      error.value = t('terminalMySessions.errorHidingActive')
    } else if (err.response?.status === 403) {
      error.value = t('terminalMySessions.errorHidingPermission')
    } else {
      error.value = err.response?.data?.error_message || t('terminalMySessions.errorHiding')
    }
  }
}

async function hideAllInactiveSessions() {
  // Get all inactive sessions (both owned and shared)
  const inactive = allSessions.value.filter(session =>
    isTerminalInactive(session)
  )
  if (inactive.length === 0) return

  const confirmed = await showConfirm(
    t('terminalMySessions.confirmHideAll', { count: inactive.length }),
    t('terminalMySessions.confirmHideAllTitle')
  )
  if (!confirmed) return

  try {
    const hidePromises = inactive.map(session =>
      axios.post(`/terminals/${session.id}/hide`)
    )
    await Promise.all(hidePromises)
    await loadSessions()
  } catch (err: any) {
    console.error('Erreur lors du masquage global:', err)
    error.value = err.response?.data?.error_message || t('terminalMySessions.errorHidingAll')
  }
}
</script>

<style scoped>
/* ===== TerminalMySessions Design System Migration ===== */

/* Page Layout */
.my-sessions-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: var(--spacing-lg);
  min-height: 600px;
}

.page-header {
  margin-bottom: var(--spacing-2xl);
  text-align: center;
}

.page-header h2 {
  margin: 0 0 var(--spacing-md) 0;
  color: var(--color-text-primary);
  font-size: var(--font-size-3xl);
  font-weight: var(--font-weight-semibold);
}

.sessions-section {
  width: 100%;
}

/* Section Headers */
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--spacing-lg);
}

.section-header h3 {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
}

/* Class view: context bar + refusal panel */
.group-context-bar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-left: var(--border-width-thick) solid var(--color-primary);
  border-radius: var(--border-radius-md);
}

.group-context-label {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.group-context-hint {
  flex: 1;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}

.group-denied {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-2xl) var(--spacing-lg);
  text-align: center;
  color: var(--color-text-secondary);
}

.group-denied i {
  color: var(--color-warning);
}

.group-denied h4 {
  margin: 0;
  color: var(--color-text-primary);
}

.group-denied p {
  margin: 0;
  max-width: 60ch;
}

/* The learner a session belongs to — only rendered in class view. */
.learner-badge {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* Loading & Empty States */
.loading-section {
  text-align: center;
  padding: var(--spacing-2xl);
  color: var(--color-text-muted);
  font-size: var(--font-size-base);
}

.empty-state,
.empty-section {
  text-align: center;
  padding: var(--spacing-2xl) var(--spacing-lg);
  color: var(--color-text-muted);
}

.empty-section i {
  margin-bottom: var(--spacing-lg);
  opacity: 0.5;
  color: var(--color-text-muted);
}

.empty-section h4 {
  margin-bottom: var(--spacing-sm);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-medium);
}

.empty-section .btn {
  margin-top: var(--spacing-md);
}

.empty-active-section {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-md);
  padding: var(--spacing-lg);
  color: var(--color-text-muted);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-md);
  border: var(--border-width-thin) dashed var(--color-border-light);
}

.empty-active-section i {
  font-size: var(--font-size-xl);
  opacity: 0.5;
}

/* Session Grid - Compact layout */
.sessions-grid {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  overflow: visible;
}

/* Separator between active and inactive sessions */
.sessions-separator {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  margin: var(--spacing-lg) 0;
  padding: 0 var(--spacing-sm);
}

.separator-line {
  flex: 1;
  height: var(--border-width-medium);
  background: linear-gradient(to right, transparent, var(--color-border-light), transparent);
}

.separator-label {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  white-space: nowrap;
  padding: var(--spacing-xs) var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-full);
  border: var(--border-width-medium) solid var(--color-border-light);
}

.sessions-separator-toggle {
  cursor: pointer;
  user-select: none;
}

.sessions-separator-toggle:hover .separator-label {
  color: var(--color-text-secondary);
  border-color: var(--color-border-medium);
}

.separator-chevron {
  font-size: 10px;
  transition: transform var(--transition-base);
}

.separator-chevron.rotated {
  transform: rotate(-90deg);
}

.inactive-section {
  margin-top: var(--spacing-md);
}

/* Compact Session Cards */
.session-card {
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  transition: all var(--transition-base);
  position: relative;
  overflow: visible;
  z-index: 1;
}

/* Active session cards - visually prominent */
.session-card:not(.inactive-terminal) {
  border-left: 4px solid var(--color-success);
  border-color: var(--color-success-border);
  background: var(--color-success-bg);
  box-shadow: var(--shadow-sm);
}

.session-card:not(.inactive-terminal):hover {
  box-shadow: var(--shadow-md);
  border-color: var(--color-success);
}

/* Ensure metadata text is readable on tinted background */
.session-card:not(.inactive-terminal) .metadata-item {
  color: var(--color-text-secondary);
}

.session-card:not(.inactive-terminal) .session-name {
  color: var(--color-success-text);
}

/* Pulse animation on active status dot */
.session-card:not(.inactive-terminal) .status-badge.text-success i {
  animation: pulse-dot 2s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.session-card.dropdown-open {
  z-index: 100 !important;
}

.session-card.inactive-terminal:hover,
.session-card:hover {
  box-shadow: var(--shadow-sm);
  border-color: var(--color-border-medium);
}

.card-header {
  padding: var(--spacing-sm) var(--spacing-md);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--spacing-md);
  overflow: visible;
}

.header-left {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.header-right {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  flex-shrink: 0;
}

.session-name {
  margin: 0;
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

/* Compact metadata row */
.session-metadata {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  flex-wrap: wrap;
}

.metadata-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.ocf-lab-machine-console {
  padding: 0;
  font-size: var(--font-size-xs);
  color: var(--color-primary);
}

.metadata-item i {
  font-size: var(--font-size-xs);
  opacity: 0.7;
}

/* Paused machine: says it takes nothing from the quota (ocf-core decides). */
.metadata-item.ocf-quota-free-badge {
  padding: 0 var(--spacing-xs);
  border-radius: var(--border-radius-sm);
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

/* Size badge — small pill with the catalog size key (XS/S/M/L/XL).
   Reuses the metadata-item font-size and gap; adds a subtle background pill
   so the size weight stands out from sibling metadata items. */
.metadata-item.size-badge {
  padding: 0 var(--spacing-xs);
  border-radius: var(--border-radius-sm);
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.5px;
}

.metadata-item.size-badge i {
  opacity: 0.9;
}

/* Network badge — globe icon coloured by whether internet access was enabled
   at composition time. Reuses the size-badge pill shape for visual parity. */
.metadata-item.network-badge {
  padding: 0 var(--spacing-xs);
  border-radius: var(--border-radius-sm);
  background-color: var(--color-bg-secondary);
}

.metadata-item.network-badge.network-on i {
  color: var(--color-success);
  opacity: 1;
}

.metadata-item.network-badge.network-off i {
  color: var(--color-text-muted);
  opacity: 0.7;
}

/* Status Badge */
.status-badge {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-sm);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  text-transform: capitalize;
}

.status-badge i {
  font-size: 8px;
}

.status-badge.text-success {
  background-color: var(--color-bg-primary);
  color: var(--color-success);
  font-weight: var(--font-weight-semibold);
  border: var(--border-width-medium) solid var(--color-success);
}

.status-badge.text-danger {
  background-color: rgba(220, 53, 69, 0.1);
  color: var(--color-danger);
}

.status-badge.text-warning {
  background-color: rgba(255, 193, 7, 0.1);
  color: var(--color-warning);
}

.status-badge.text-muted {
  background-color: rgba(108, 117, 125, 0.1);
  color: var(--color-text-muted);
}

/* Compact action buttons */
.card-actions-compact {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--color-text-secondary);
  border-radius: var(--border-radius-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.btn-icon:hover:not(:disabled) {
  background-color: var(--color-bg-secondary);
  color: var(--color-primary);
}

.btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-icon.btn-primary {
  background-color: var(--color-primary);
  color: var(--color-white);
}

.btn-icon.btn-primary:hover:not(:disabled) {
  background-color: var(--color-primary);
  opacity: 0.9;
  transform: translateY(-1px);
}

.btn-icon.btn-danger {
  color: var(--color-danger);
}

.btn-icon.btn-danger:hover:not(:disabled) {
  background-color: rgba(220, 53, 69, 0.1);
  color: var(--color-danger);
}

.btn-icon.btn-stop {
  background-color: var(--color-danger);
  color: var(--color-white);
  border-radius: var(--border-radius-sm);
}

.btn-icon.btn-stop:hover:not(:disabled) {
  background-color: var(--color-danger);
  opacity: 0.85;
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.btn-icon.btn-view {
  background-color: var(--color-success);
  color: var(--color-white);
  border-radius: var(--border-radius-sm);
  text-decoration: none;
}

.btn-icon.btn-view:hover:not(:disabled) {
  background-color: var(--color-success);
  opacity: 0.85;
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

/* Play (resume) button — green */
.btn-icon.btn-play {
  background-color: var(--color-success);
  color: var(--color-white);
  border-radius: var(--border-radius-sm);
}

.btn-icon.btn-play:hover:not(:disabled) {
  background-color: var(--color-success);
  opacity: 0.85;
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

/* Trash (delete permanently) button — red, more emphatic than stop */
.btn-icon.btn-trash {
  background-color: var(--color-bg-primary);
  color: var(--color-danger);
  border: var(--border-width-thin) solid var(--color-danger);
  border-radius: var(--border-radius-sm);
}

.btn-icon.btn-trash:hover:not(:disabled) {
  background-color: var(--color-danger);
  color: var(--color-white);
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

/* Auto-delete countdown next to the badge */
.idle-countdown {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  color: var(--color-warning-text);
  background-color: var(--color-warning-bg);
  border: var(--border-width-thin) solid var(--color-warning-border);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-sm);
}

.idle-countdown i {
  color: var(--color-warning);
}

/* Delete confirmation warning block inside the modal */
.delete-warning {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
}

.delete-warning i {
  flex-shrink: 0;
  margin-top: 2px;
}

/* iframe code textarea - specific style for modal content */
.iframe-code {
  width: 100%;
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-xs);
  padding: var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-sm);
  resize: vertical;
  background-color: var(--color-bg-secondary);
  color: var(--color-text-primary);
}

/* Alert Styles */
.alert {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-sm);
  margin: var(--spacing-md) 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: var(--font-size-sm);
}

.alert-danger {
  background-color: rgba(220, 53, 69, 0.1);
  color: var(--color-danger);
  border: var(--border-width-thin) solid var(--color-danger);
}

/* Buttons - Using Design System Classes */
.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-md);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-normal);
  text-align: center;
  white-space: nowrap;
  vertical-align: middle;
  cursor: pointer;
  border: var(--border-width-medium) solid transparent;
  border-radius: var(--border-radius-md);
  text-decoration: none;
  transition: all var(--transition-base);
  font-family: var(--font-family-primary);
}

.btn:hover:not(:disabled) {
  opacity: 0.9;
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  transform: none;
}

.btn-sm {
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: var(--font-size-xs);
  border-radius: var(--border-radius-sm);
}

.btn-primary {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-white);
}

.btn-secondary {
  background-color: var(--color-secondary);
  border-color: var(--color-secondary);
  color: var(--color-white);
}

.btn-info {
  background-color: var(--color-info);
  border-color: var(--color-info);
  color: var(--color-white);
}

.btn-warning {
  background-color: var(--color-warning);
  border-color: var(--color-warning);
  color: var(--color-gray-900);
}

.btn-success {
  background-color: var(--color-success);
  border-color: var(--color-success);
  color: var(--color-white);
}

.btn-outline-secondary {
  background-color: transparent;
  border-color: var(--color-secondary);
  color: var(--color-secondary);
}

.btn-outline-danger {
  background-color: transparent;
  border-color: var(--color-danger);
  color: var(--color-danger);
}

/* Header & Status Groups */
.header-actions {
  display: flex;
  gap: var(--spacing-sm);
  flex-wrap: wrap;
}

.group-filter-select {
  padding: var(--spacing-xs) var(--spacing-md);
  border: var(--border-width-medium) solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: all var(--transition-base);
  max-width: 200px;
}

.group-filter-select:hover {
  border-color: var(--color-primary);
}

.group-filter-select:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-primary);
}

.status-group {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
}

/* Sync Indicators */
.sync-indicator {
  font-size: var(--font-size-xs);
}

.sync-badge {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  border-radius: var(--border-radius-sm);
  font-size: var(--font-size-xs);
}

.sync-badge.updated {
  background-color: rgba(23, 162, 184, 0.1);
  color: var(--color-info);
}

.sync-badge.current {
  background-color: rgba(40, 167, 69, 0.1);
  color: var(--color-success);
}


.sync-description {
  margin-bottom: var(--spacing-lg);
  padding: var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-left: 3px solid var(--color-info);
  border-radius: var(--border-radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.sync-info-note {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: rgba(23, 162, 184, 0.1);
  border-left: 3px solid var(--color-info);
  border-radius: var(--border-radius-sm);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.sync-info-note i {
  color: var(--color-info);
  font-size: var(--font-size-base);
}

.sync-summary {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
}

.sync-summary:has(.summary-item:nth-child(2)) {
  grid-template-columns: 1fr 1fr;
}

.summary-item {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border-radius: var(--border-radius-md);
  border: var(--border-width-thin) solid var(--color-border-light);
}

.summary-item .label {
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
  font-weight: var(--font-weight-medium);
}

.summary-item .value {
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.summary-item .value.highlight-success {
  color: var(--color-success);
}

.summary-item .value.highlight-danger {
  color: var(--color-danger);
}

.sync-errors {
  margin-top: var(--spacing-lg);
}

.sync-errors ul {
  list-style-type: none;
  padding: 0;
}

.sync-errors li {
  padding: var(--spacing-xs) 0;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

/* Text Color Utilities */
.text-success { color: var(--color-success) !important; }
.text-danger { color: var(--color-danger) !important; }
.text-warning { color: var(--color-warning) !important; }
.text-muted { color: var(--color-text-muted) !important; }

/* Inactive Terminal Styles */
.inactive-terminal {
  opacity: 0.7;
  background-color: var(--color-bg-secondary);
}

.inactive-terminal .card-header {
  background-color: var(--color-bg-tertiary) !important;
  color: var(--color-text-muted);
}

/* Instance Type Badge */
.instance-type {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-info);
}

.instance-type i {
  color: var(--color-text-muted);
  opacity: 0.7;
}

/* Compact Terminal Name Editing */
.session-title-display {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
}

.btn-edit-name {
  opacity: 0;
  transition: opacity var(--transition-base);
}

.session-title-display:hover .btn-edit-name {
  opacity: 1;
}

.session-title-edit {
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  flex: 1;
}

.name-input-compact {
  flex: 1;
  min-width: 200px;
  padding: var(--spacing-xs) var(--spacing-sm);
  border: var(--border-width-medium) solid var(--color-border-medium);
  border-radius: var(--border-radius-sm);
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-semibold);
  font-family: var(--font-family-primary);
  background-color: var(--color-bg-primary);
  color: var(--color-text-primary);
  transition: all var(--transition-base);
}

.name-input-compact:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-primary);
}

.name-input-compact:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Responsive Design */
@media (max-width: 768px) {
  .my-sessions-page {
    padding: var(--spacing-sm);
  }

  .page-header h2 {
    font-size: var(--font-size-2xl);
  }

  .section-header {
    flex-direction: column;
    gap: var(--spacing-md);
    align-items: stretch;
  }

  .header-actions {
    flex-direction: column;
  }

  .header-actions .btn {
    width: 100%;
  }

  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: var(--spacing-sm);
  }

  .header-right {
    width: 100%;
    justify-content: space-between;
  }

  .session-metadata {
    flex-wrap: wrap;
  }
}

/* Dropdown Menu Styles */
.dropdown-container {
  position: relative;
}

.dropdown-menu {
  position: absolute !important;
  top: calc(100% + var(--spacing-xs)) !important;
  right: 0 !important;
  min-width: 200px;
  background-color: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  box-shadow: var(--shadow-lg);
  overflow: visible;
  z-index: 10001 !important;
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  pointer-events: auto !important;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: var(--spacing-sm) var(--spacing-md);
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  cursor: pointer;
  transition: all var(--transition-fast);
}

.dropdown-item:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-primary);
}

.dropdown-item i {
  width: 18px;
  text-align: center;
  font-size: var(--font-size-base);
  opacity: 0.7;
}

.dropdown-item:hover i {
  opacity: 1;
}

.dropdown-divider {
  height: 1px;
  background-color: var(--color-border-light);
  margin: var(--spacing-xs) 0;
}

/* Toggle Hidden Checkbox Styles */
.toggle-hidden-label {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-md);
  background-color: var(--color-bg-secondary);
  border: var(--border-width-medium) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  transition: all var(--transition-base);
  user-select: none;
}

.toggle-hidden-label:hover {
  background-color: var(--color-bg-tertiary);
  border-color: var(--color-border-medium);
}

.toggle-hidden-checkbox {
  appearance: none;
  width: 18px;
  height: 18px;
  border: var(--border-width-medium) solid var(--color-border-medium);
  border-radius: var(--border-radius-sm);
  background-color: var(--color-bg-primary);
  cursor: pointer;
  position: relative;
  transition: all var(--transition-base);
  flex-shrink: 0;
}

.toggle-hidden-checkbox:checked {
  background-color: var(--color-primary);
  border-color: var(--color-primary);
}

.toggle-hidden-checkbox:checked::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 2px;
  width: 5px;
  height: 9px;
  border: solid var(--color-white);
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.toggle-hidden-checkbox:focus {
  outline: none;
  box-shadow: var(--shadow-focus-primary);
}
</style>