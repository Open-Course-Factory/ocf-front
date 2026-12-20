<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * Copyright (c) - All Rights Reserved.
 *
 * See the LICENSE file for more information.
 */
-->

<!-- Renders the REAL shared components and classes, unstyled by this page,
     so any drift between them and the design system shows up here. -->
<template>
  <PageFrame class="design-system-audit">
    <div class="audit-header">
      <h1><Palette :size="20" aria-hidden="true" /> {{ t('designSystem.title') }}</h1>
      <div class="theme-toggle">
        <button
          v-for="theme in (['light', 'dark'] as const)"
          :key="theme"
          type="button"
          :class="{ active: currentTheme === theme }"
          :aria-pressed="currentTheme === theme"
          @click="setTheme(theme)"
        >
          <component :is="theme === 'light' ? Sun : Moon" :size="16" aria-hidden="true" /> {{ t(`designSystem.${theme}`) }}
        </button>
      </div>
    </div>

    <div class="audit-grid">
      <!-- 1. Tokens -->
      <section class="audit-section audit-section--wide">
        <h2 class="section-title">{{ t('designSystem.tokens') }}</h2>
        <div class="section-body">
          <div v-for="group in tokenGroups" :key="group.prefix">
            <h3 class="caption">{{ t(`designSystem.${group.label}`) }}</h3>
            <div class="token-list">
              <div v-for="token in group.tokens" :key="token" class="token">
                <div class="token-swatch" :style="`${group.prop}: var(${token})`">
                  {{ group.prop === 'font-size' ? 'Aa' : '' }}
                </div>
                <code>{{ token }}</code>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. Buttons -->
      <section class="audit-section audit-section--wide">
        <h2 class="section-title">{{ t('designSystem.buttons') }}</h2>
        <div class="section-body">
          <h3 class="caption">UI/Button.vue</h3>
          <div class="dsa-row">
            <Button v-for="v in buttonVariants" :key="v" :variant="v" size="md">{{ v }}</Button>
          </div>
          <div class="dsa-row">
            <Button>{{ t('designSystem.noProps') }}</Button>
            <Button variant="primary" size="sm">sm</Button>
            <Button variant="primary" size="lg">lg</Button>
            <Button variant="primary" size="md" :icon="Plus">icon</Button>
            <Button variant="primary" size="md" disabled>disabled</Button>
            <Button variant="primary" size="md" loading>loading</Button>
          </div>
          <h3 class="caption">.btn</h3>
          <div class="dsa-row">
            <button v-for="c in rawButtonClasses" :key="c" type="button" :class="['btn', c]">{{ c }}</button>
          </div>
          <div class="dsa-row">
            <button type="button" class="btn btn-primary btn-sm">btn-sm</button>
            <button type="button" class="btn btn-primary btn-lg">btn-lg</button>
            <button type="button" class="btn btn-primary"><Plus :size="16" aria-hidden="true" /> icon</button>
            <button type="button" class="btn btn-primary" disabled>disabled</button>
            <button type="button" class="btn-icon" :aria-label="t('designSystem.more')"><EllipsisVertical :size="16" aria-hidden="true" /></button>
          </div>
          <h3 class="caption">.labinux-btn (generic list, board 449)</h3>
          <div class="dsa-row">
            <button type="button" class="labinux-btn">labinux-btn</button>
            <button type="button" class="labinux-btn is-quiet">is-quiet</button>
            <button type="button" class="labinux-btn is-small">is-small</button>
            <button type="button" class="labinux-btn is-primary">is-primary</button>
            <button type="button" class="labinux-btn is-danger">is-danger</button>
            <button type="button" class="labinux-btn is-destructive">is-destructive</button>
            <button type="button" class="labinux-btn" disabled>disabled</button>
            <button type="button" class="labinux-icon-btn" :aria-label="t('designSystem.more')">⋯</button>
          </div>
          <h3 class="caption">.labinux-menu-item</h3>
          <div class="dsa-row" style="flex-direction: column; align-items: stretch; max-width: 220px">
            <button type="button" class="labinux-menu-item">labinux-menu-item</button>
            <button type="button" class="labinux-menu-item is-danger">is-danger</button>
          </div>
        </div>
      </section>

      <!-- 3. Forms -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.forms') }}</h2>
        <div class="section-body">
          <h3 class="caption">UI/FormGroup.vue</h3>
          <FormGroup id="dsa-name" :label="t('designSystem.name')" :help-text="t('designSystem.help')" required>
            <input id="dsa-name" class="form-control" :placeholder="t('designSystem.placeholder')" />
          </FormGroup>
          <FormGroup id="dsa-email" label="Email" :error="t('designSystem.error')">
            <input id="dsa-email" class="form-control is-invalid" value="not-an-email" />
          </FormGroup>
          <h3 class="caption">.form-group</h3>
          <div class="form-group">
            <label for="dsa-select">{{ t('designSystem.choice') }}</label>
            <select id="dsa-select" class="form-control"><option>Ubuntu</option><option>Debian</option></select>
          </div>
          <div class="form-group">
            <label for="dsa-text">{{ t('designSystem.description') }}</label>
            <textarea id="dsa-text" class="form-control" rows="2"></textarea>
          </div>
          <div class="form-group">
            <label for="dsa-disabled">{{ t('designSystem.disabled') }}</label>
            <input id="dsa-disabled" class="form-control" disabled value="read-only" />
          </div>
          <div class="form-check">
            <input id="dsa-check" type="checkbox" class="form-check-input" checked />
            <label for="dsa-check" class="form-check-label">{{ t('designSystem.checkbox') }}</label>
          </div>
          <h3 class="caption">.labinux-field (board 449)</h3>
          <div class="labinux-form">
            <div class="labinux-field">
              <label for="dsa-lx-name" class="labinux-field-label">{{ t('designSystem.name') }}<span class="labinux-required">&nbsp;*</span></label>
              <input id="dsa-lx-name" class="labinux-input" aria-invalid="true" aria-describedby="dsa-lx-name-help" />
              <span id="dsa-lx-name-help" class="labinux-field-help is-error">{{ t('designSystem.error') }}</span>
            </div>
            <label class="labinux-check"><input type="checkbox" checked />{{ t('designSystem.checkbox') }}</label>
            <p class="labinux-required-legend"><span class="labinux-required">*</span> {{ t('designSystem.help') }}</p>
          </div>
        </div>
      </section>

      <!-- 4. Alerts -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.alerts') }}</h2>
        <div class="section-body">
          <h3 class="caption">UI/ErrorAlert.vue</h3>
          <ErrorAlert :message="t('designSystem.error')" />
          <h3 class="caption">.alert</h3>
          <div class="alert alert-success"><CircleCheck :size="16" aria-hidden="true" /> alert-success</div>
          <div class="alert alert-warning"><TriangleAlert :size="16" aria-hidden="true" /> alert-warning</div>
          <div class="alert alert-danger"><CircleX :size="16" aria-hidden="true" /> alert-danger</div>
          <div class="alert alert-info"><Info :size="16" aria-hidden="true" /> alert-info</div>
          <h3 class="caption">.labinux-auth-action</h3>
          <button type="button" class="btn btn-primary labinux-auth-action">btn-primary labinux-auth-action</button>
          <button type="button" class="btn btn-neutral labinux-auth-action">btn-neutral labinux-auth-action</button>
        </div>
      </section>

      <!-- 5. Badges -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.badges') }}</h2>
        <div class="section-body">
          <h3 class="caption">AdminBadge / BetaBadge</h3>
          <div class="dsa-row">
            <AdminBadge />
            <AdminBadge icon-only />
            <BetaBadge size="small" />
            <BetaBadge />
            <BetaBadge size="large" />
          </div>
          <h3 class="caption">.badge</h3>
          <div class="dsa-row">
            <span v-for="c in badgeClasses" :key="c" :class="['badge', c]">{{ c }}</span>
          </div>
          <h3 class="caption">UI/UiLabel.vue</h3>
          <div class="dsa-row">
            <UiLabel>{{ t('designSystem.badges') }}</UiLabel>
          </div>
        </div>
      </section>

      <!-- 6. Cards -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.cards') }}</h2>
        <div class="section-body">
          <h3 class="caption">UI/SettingsCard.vue</h3>
          <SettingsCard :title="t('designSystem.cardTitle')" :icon="User">
            <template #headerActions>
              <Button variant="outline-primary" size="sm">{{ t('designSystem.edit') }}</Button>
            </template>
            <p>{{ t('designSystem.cardBody') }}</p>
          </SettingsCard>
          <h3 class="caption">.card</h3>
          <div class="card">
            <div class="card-header"><h3>{{ t('designSystem.cardTitle') }}</h3></div>
            <div class="card-body"><p>{{ t('designSystem.cardBody') }}</p></div>
          </div>
        </div>
      </section>

      <!-- 7. Tabs + 8. Menus -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.tabsMenus') }}</h2>
        <div class="section-body">
          <h3 class="caption">Common/TabStrip.vue</h3>
          <TabStrip v-model="activeTab" :tabs="tabs" :aria-label="t('designSystem.tabsMenus')" />
          <h3 class="caption">Common/DropdownMenu.vue</h3>
          <DropdownMenu align="left" :trigger-label="t('designSystem.more')">
            <button type="button" class="ocf-dropdown-item"><Pencil :size="16" aria-hidden="true" /> {{ t('designSystem.edit') }}</button>
            <button type="button" class="ocf-dropdown-item" disabled><Copy :size="16" aria-hidden="true" /> {{ t('designSystem.disabled') }}</button>
            <button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger"><Trash2 :size="16" aria-hidden="true" /> {{ t('designSystem.delete') }}</button>
          </DropdownMenu>
        </div>
      </section>

      <!-- 9. Lists of machines, and of what is like them -->
      <section class="audit-section audit-section--wide">
        <h2 class="section-title">{{ t('designSystem.lists') }}</h2>
        <div class="section-body">
          <h3 class="caption">Common/PageFrame.vue</h3>
          <div class="dsa-frame"><PageFrame><div>{{ t('designSystem.pageFrame') }}</div></PageFrame></div>
          <h3 class="caption">Common/PageHeader.vue</h3>
          <PageHeader :title="t('designSystem.cardTitle')" :intro="t('designSystem.cardBody')">
            <Button variant="primary">{{ t('designSystem.create') }}</Button>
          </PageHeader>
          <h3 class="caption">PageHeader promise, accent (showcase-common.css: labinux-kicker)</h3>
          <PageHeader :title="t('designSystem.cardTitle')" :promise="t('designSystem.promise')" :accent="t('designSystem.promiseAccent')" :intro="t('designSystem.cardBody')">
            <Button variant="primary">{{ t('designSystem.create') }}</Button>
          </PageHeader>
          <h3 class="caption">labinux-section-title</h3>
          <h2 class="labinux-section-title">{{ t('designSystem.cardTitle') }}</h2>
          <h3 class="caption">Common/FilterChips.vue</h3>
          <FilterChips v-model="filter" :options="filters" :label="t('designSystem.choice')" show-label />
          <h3 class="caption">Common/RowList.vue, Common/ListRow.vue</h3>
          <RowList :more-label="t('designSystem.more')">
            <ListRow :title="t('designSystem.cardTitle')" :description="t('designSystem.cardBody')" details="Debian · S" accent="var(--gradient-brand)">
              <template #lead><Server :size="24" aria-hidden="true" /></template>
              <template #badges><span class="badge badge-success">badge-success</span></template>
              <template #action><Button variant="outline-primary">{{ t('designSystem.edit') }}</Button></template>
              <template #menu><button type="button" class="ocf-dropdown-item ocf-dropdown-item--danger">{{ t('designSystem.delete') }}</button></template>
            </ListRow>
          </RowList>
          <h3 class="caption">Common/StateLabel.vue</h3>
          <div class="dsa-row">
            <StateLabel v-for="tone in (['success', 'warning', 'danger', 'muted'] as const)" :key="tone" :tone="tone">{{ tone }}</StateLabel>
            <StateLabel over>over</StateLabel>
          </div>
          <h3 class="caption">Common/FoldSection.vue</h3>
          <FoldSection :title="t('designSystem.cardTitle')" meta="4" :folded="foldedDemo" @toggle="foldedDemo = !foldedDemo">
            <RowList><ListRow :title="t('designSystem.cardTitle')" details="Debian · S" /></RowList>
          </FoldSection>
          <h3 class="caption">Class/Live/LearnerRow.vue</h3>
          <RowList>
            <LearnerRow v-for="row in learnerRows" :key="row.state" :row="row" :selected="row.state === 'waiting'" :now="0" names-lab :participant="null" />
          </RowList>
          <h3 class="caption">Class/Live/LabTrack.vue</h3>
          <LabTrack :track="labTrack" pickable />
          <h3 class="caption">Terminal/MachineRow.vue</h3>
          <RowList>
            <MachineRow v-for="state in machineStates" :key="state" :session-id="`dsa-${state}`" :state="state" :title="t('designSystem.cardTitle')" details="Debian · S" persistent />
          </RowList>
          <h3 class="caption">Terminal/MachineTile.vue</h3>
          <div class="dsa-row">
            <MachineTile title="Debian" description="Trixie" brand="fab fa-debian" selected available />
            <MachineTile title="Ubuntu" description="22.04 LTS" brand="fab fa-ubuntu" :selected="false" :refusal="t('designSystem.disabled')" />
          </div>
          <h3 class="caption">Terminal/MachineSettingsPanel.vue</h3>
          <MachineSettingsPanel title="Debian" :description="t('designSystem.cardBody')" :remaining="3" />
        </div>
      </section>

      <!-- 10. Tables -->
      <section class="audit-section audit-section--wide">
        <h2 class="section-title">{{ t('designSystem.tables') }}</h2>
        <div class="section-body">
          <h3 class="caption">Generic/EntityTable.vue</h3>
          <EntityTable :columns="columns" :rows="rows" searchable show-count>
            <template #row-actions>
              <button type="button" class="btn-icon" :aria-label="t('designSystem.edit')"><Pencil :size="16" aria-hidden="true" /></button>
            </template>
          </EntityTable>
          <h3 class="caption">.labinux-pill</h3>
          <div class="dsa-row">
            <span class="labinux-pill">muted</span>
            <span class="labinux-pill is-success">is-success</span>
            <span class="labinux-pill is-warning">is-warning</span>
            <span class="labinux-pill is-danger">is-danger</span>
            <span class="labinux-pill is-info">is-info</span>
            <span class="labinux-pill is-tag">is-tag</span>
          </div>
          <h3 class="caption">.labinux-panel (board 458)</h3>
          <section class="labinux-panel">
            <h2 class="labinux-panel-title">labinux-panel-title</h2>
            <dl class="labinux-facts"><div><dt>dt</dt><dd>dd</dd></div><div><dt>dt</dt><dd>dd</dd></div></dl>
            <ul class="labinux-checklist"><li><Check :size="18" aria-hidden="true" />labinux-checklist</li></ul>
          </section>
          <h3 class="caption">.labinux-panel-table</h3>
          <section class="labinux-panel">
            <table class="labinux-panel-table">
              <thead><tr><th scope="col">th</th><th scope="col">th</th><th scope="col"></th></tr></thead>
              <tbody><tr><td class="is-lead">is-lead</td><td class="is-number">12,00 €</td><td class="is-action"><button type="button" class="labinux-btn is-small">is-action</button></td></tr></tbody>
            </table>
          </section>
          <h3 class="caption">.labinux-notice</h3>
          <div v-for="tone in ['is-info', 'is-success', 'is-warning', 'is-danger']" :key="tone" class="labinux-notice" :class="tone">
            <CircleAlert :size="20" aria-hidden="true" />
            <p>{{ tone }}</p>
            <button type="button" class="labinux-btn">labinux-btn</button>
          </div>
          <h3 class="caption">.labinux-choice</h3>
          <label class="labinux-choice"><input type="radio" name="dsa-choice" checked /><span><strong>labinux-choice</strong><span class="labinux-choice-help">labinux-choice-help</span></span></label>
          <h3 class="caption">table.ocf-data-table</h3>
          <table class="ocf-data-table">
            <thead><tr><th v-for="c in columns" :key="c.key">{{ c.label }}</th></tr></thead>
            <tbody>
              <tr v-for="r in rows" :key="r.id"><td>{{ r.name }}</td><td>{{ r.email }}</td><td>{{ r.role }}</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 11. Pagination and progress -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.progress') }}</h2>
        <div class="section-body">
          <h3 class="caption">Common/ClientPager.vue</h3>
          <ClientPager
            :current-page="page"
            :total-pages="5"
            :total-items="42"
            :showing-from="(page - 1) * 10 + 1"
            :showing-to="Math.min(page * 10, 42)"
            testid-prefix="dsa"
            @previous="page--"
            @next="page++"
          />
          <h3 class="caption">Common/ProgressBar.vue</h3>
          <div class="stack">
            <ProgressBar :value="25" />
            <ProgressBar :value="60" variant="success" />
            <ProgressBar :value="85" variant="warning" />
            <ProgressBar :value="100" variant="danger" />
            <ProgressBar :value="0" indeterminate />
          </div>
        </div>
      </section>

      <!-- 12. Empty states -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.empty') }}</h2>
        <div class="section-body">
          <h3 class="caption">Common/EmptyState.vue</h3>
          <EmptyState
            :icon="FlaskConical"
            :title="t('designSystem.emptyTitle')"
            :description="t('designSystem.emptyText')"
            :action-text="t('designSystem.create')"
            :action-icon="Plus"
          />
          <h3 class="caption">.empty-state</h3>
          <div class="empty-state">
            <Inbox :size="40" aria-hidden="true" />
            <p>{{ t('designSystem.emptyTitle') }}</p>
          </div>
        </div>
      </section>

      <!-- Monitoring and settings pages (board 460) -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.adminPages') }}</h2>
        <div class="section-body">
          <h3 class="caption">Admin/RefreshStatus.vue</h3>
          <RefreshStatus :refreshed-at="auditNow" :failed="false" :refreshing="false" />
          <RefreshStatus :refreshed-at="auditNow" failed :refreshing="false" />
          <h3 class="caption">Common/FigureTile.vue</h3>
          <div class="dsa-row">
            <FigureTile :label="t('designSystem.figure')" :value="4" />
            <FigureTile :label="t('designSystem.figureAlarm')" :value="2" alarm />
          </div>
          <h3 class="caption">Common/SaveRow.vue</h3>
          <SaveRow :saved="t('designSystem.saved')" />
        </div>
      </section>

      <!-- 13. Modal -->
      <section class="audit-section">
        <h2 class="section-title">{{ t('designSystem.modal') }}</h2>
        <div class="section-body">
          <h3 class="caption">Modals/BaseModal.vue</h3>
          <div class="dsa-row">
            <button v-for="s in modalSizes" :key="s" type="button" class="btn btn-secondary" @click="modalSize = s">{{ s }}</button>
          </div>
          <BaseModal
            :visible="modalSize !== null"
            :size="modalSize ?? 'medium'"
            :title="t('designSystem.modal')"
            :title-icon="AppWindow"
            show-default-footer
            :confirm-text="t('designSystem.confirm')"
            :cancel-text="t('designSystem.cancel')"
            @close="modalSize = null"
            @confirm="modalSize = null"
          >
            <p>{{ t('designSystem.cardBody') }}</p>
          </BaseModal>
        </div>
      </section>
    </div>
  </PageFrame>
</template>

<script setup lang="ts">
import { AppWindow, Check, CircleAlert, CircleCheck, CircleX, Copy, EllipsisVertical, Eye, FlaskConical, Inbox, Info, Moon, Palette, Pencil, Plus, Server, Settings, Sun, Trash2, TriangleAlert, User, Users } from 'lucide-vue-next'
import { ref, computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import { useTheme } from '../../composables/useTheme'
import vars from '../../assets/styles/variables.css?raw'
import Button from '../UI/Button.vue'
import FormGroup from '../UI/FormGroup.vue'
import ErrorAlert from '../UI/ErrorAlert.vue'
import SettingsCard from '../UI/SettingsCard.vue'
import AdminBadge from '../Common/AdminBadge.vue'
import BetaBadge from '../Common/BetaBadge.vue'
import UiLabel from '../UI/UiLabel.vue'
import TabStrip from '../Common/TabStrip.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import FilterChips from '../Common/FilterChips.vue'
import ListRow from '../Common/ListRow.vue'
import PageFrame from '../Common/PageFrame.vue'
import PageHeader from '../Common/PageHeader.vue'
import RowList from '../Common/RowList.vue'
import FoldSection from '../Common/FoldSection.vue'
import LabTrack from '../Class/Live/LabTrack.vue'
import LearnerRow from '../Class/Live/LearnerRow.vue'
import { LEARNER_STATES, type LiveRow } from '../../composables/useClassLive'
import StateLabel from '../Common/StateLabel.vue'
import MachineRow from '../Terminal/MachineRow.vue'
import MachineSettingsPanel from '../Terminal/MachineSettingsPanel.vue'
import MachineTile from '../Terminal/MachineTile.vue'
import ClientPager from '../Common/ClientPager.vue'
import ProgressBar from '../Common/ProgressBar.vue'
import EmptyState from '../Common/EmptyState.vue'
import FigureTile from '../Common/FigureTile.vue'
import SaveRow from '../Common/SaveRow.vue'
import RefreshStatus from '../Admin/RefreshStatus.vue'
import EntityTable from '../Generic/EntityTable.vue'
import BaseModal from '../Modals/BaseModal.vue'

const { t } = useTranslations({
  en: {
    designSystem: {
      adminPages: 'Monitoring and settings pages',
      figure: 'Operations waiting',
      figureAlarm: 'Operations given up',
      saved: 'Saved.',
      title: 'Labinux design system audit',
      light: 'Light',
      dark: 'Dark',
      tokens: '1. Tokens',
      colors: 'Colors',
      spacing: 'Spacing',
      radius: 'Radius',
      shadows: 'Shadows',
      typography: 'Font sizes',
      buttons: '2. Buttons',
      noProps: 'No props',
      forms: '3. Forms',
      name: 'Name',
      help: 'Help text under the field',
      placeholder: 'Type here',
      error: 'This value is not valid',
      choice: 'Distribution',
      description: 'Description',
      disabled: 'Disabled',
      checkbox: 'Checkbox',
      alerts: '4. Alerts',
      badges: '5. Badges',
      cards: '6. Cards',
      cardTitle: 'Profile',
      cardBody: 'Sample content inside the container.',
      promise: 'A short promise,',
      promiseAccent: 'its end in the accent.',
      pageFrame: 'The root of every page: it sets the width, the margins and the room between the parts. A page never sets its own.',
      edit: 'Edit',
      delete: 'Delete',
      more: 'More actions',
      tabsMenus: '7-8. Tabs and menus',
      tabOverview: 'Overview',
      tabMembers: 'Members',
      tabSettings: 'Settings',
      lists: '9. Lists',
      tables: '10. Tables',
      role: 'Role',
      progress: '11. Pagination and progress',
      empty: '12. Empty states',
      emptyTitle: 'No lab yet',
      emptyText: 'Create your first lab to see it here.',
      create: 'Create',
      modal: '13. Modal',
      confirm: 'Confirm',
      cancel: 'Cancel'
    }
  },
  fr: {
    designSystem: {
      adminPages: 'Pages de surveillance et de réglages',
      figure: 'Opérations en attente',
      figureAlarm: 'Opérations abandonnées',
      saved: 'Enregistré.',
      title: 'Audit du design system Labinux',
      light: 'Clair',
      dark: 'Sombre',
      tokens: '1. Jetons',
      colors: 'Couleurs',
      spacing: 'Espacements',
      radius: 'Arrondis',
      shadows: 'Ombres',
      typography: 'Tailles de police',
      buttons: '2. Boutons',
      noProps: 'Sans props',
      forms: '3. Formulaires',
      name: 'Nom',
      help: 'Texte d’aide sous le champ',
      placeholder: 'Saisissez ici',
      error: 'Cette valeur n’est pas valide',
      choice: 'Distribution',
      description: 'Description',
      disabled: 'Désactivé',
      checkbox: 'Case à cocher',
      alerts: '4. Alertes',
      badges: '5. Badges',
      cards: '6. Cartes',
      cardTitle: 'Profil',
      cardBody: 'Exemple de contenu dans le conteneur.',
      promise: 'Une courte promesse,',
      promiseAccent: 'sa fin en couleur.',
      pageFrame: 'La racine de chaque page\u00a0: elle fixe la largeur, les marges et l\'espace entre les parties. Une page ne fixe jamais les siens.',
      edit: 'Modifier',
      delete: 'Supprimer',
      more: 'Plus d’actions',
      tabsMenus: '7-8. Onglets et menus',
      tabOverview: 'Aperçu',
      tabMembers: 'Membres',
      tabSettings: 'Paramètres',
      lists: '9. Listes',
      tables: '10. Tableaux',
      role: 'Rôle',
      progress: '11. Pagination et progression',
      empty: '12. États vides',
      emptyTitle: 'Aucun lab pour l’instant',
      emptyText: 'Créez votre premier lab pour le voir ici.',
      create: 'Créer',
      modal: '13. Fenêtre modale',
      confirm: 'Confirmer',
      cancel: 'Annuler'
    }
  }
})

// The time RefreshStatus shows on this page.
const auditNow = new Date()

const { currentTheme, setTheme } = useTheme()

// Every token declared in variables.css (redeclared in the dark block, hence the Set).
const declaredTokens = [...new Set(vars.match(/--[\w-]+(?=\s*:)/g))]
const tokenGroups = [
  { prefix: '--color-', prop: 'background', label: 'colors' },
  { prefix: '--spacing-', prop: 'width', label: 'spacing' },
  { prefix: '--border-radius-', prop: 'border-radius', label: 'radius' },
  { prefix: '--shadow-', prop: 'box-shadow', label: 'shadows' },
  { prefix: '--font-size-', prop: 'font-size', label: 'typography' }
].map(group => ({ ...group, tokens: declaredTokens.filter(token => token.startsWith(group.prefix)) }))

const buttonVariants = ['primary', 'secondary', 'danger', 'warning', 'info', 'outline-primary', 'outline-secondary', 'ghost'] as const
const rawButtonClasses = ['btn-primary', 'btn-secondary', 'btn-danger', 'btn-success', 'btn-outline-primary', 'btn-outline-danger']
const badgeClasses = ['badge-primary', 'badge-secondary', 'badge-success', 'badge-warning', 'badge-danger', 'badge-soft-success', 'badge-soft-warning', 'badge-soft-danger', 'badge-soft-info', 'badge-soft-purple', 'badge-soft-neutral']

const foldedDemo = ref(false)
const machineStates = ['running', 'stopped', 'preparing', 'ended'] as const
// A class being followed: one learner in each state, and where the lab stands.
const learnerRows: LiveRow[] = LEARNER_STATES.map((state, i) => ({
  userId: state, name: `Alice ${i + 1}`, state, unopened: [], elsewhereOn: 'Linux',
  lab: {
    assignment_id: 'a', scenario_id: 's', scenario_title: 'Lab', status: state === 'done' ? 'completed' : 'in_progress',
    current_step: i + 1, current_step_number: i + 2, current_step_elapsed_seconds: 600, total_steps: 8, hints_used: 0,
    failed_attempts: 4, waiting_at_gate: state === 'waiting', present: state !== 'away' && state !== 'elsewhere', needs_help: state === 'help'
  }
}))
const labTrack = {
  lab: { id: 'a', scenarioId: 's', title: 'Lab', totalSteps: 8, stepGate: 5, present: 6 },
  stops: [{ step: 2, count: 3, needsHelp: false }, { step: 4, count: 2, needsHelp: true }],
  done: 1
}
const filter = ref('all')
const filters = [{ value: 'all', label: 'Linux', count: 3 }, { value: 'debian', label: 'Debian', count: 1 }, { value: 'ubuntu', label: 'Ubuntu', count: 2 }]
const activeTab = ref('overview')
const tabs = computed(() => [
  { key: 'overview', label: t('designSystem.tabOverview'), icon: Eye },
  { key: 'members', label: t('designSystem.tabMembers'), icon: Users },
  { key: 'settings', label: t('designSystem.tabSettings'), icon: Settings }
])

const columns = computed(() => [
  { key: 'name', label: t('designSystem.name'), sortable: true },
  { key: 'email', label: 'Email', sortable: true },
  { key: 'role', label: t('designSystem.role') }
])
const rows = [
  { id: 1, name: 'Alice Martin', email: 'alice@example.com', role: 'owner' },
  { id: 2, name: 'Bruno Petit', email: 'bruno@example.com', role: 'manager' },
  { id: 3, name: 'Chloé Durand', email: 'chloe@example.com', role: 'member' }
]

const page = ref(1)

const modalSizes = ['small', 'medium', 'large', 'xlarge'] as const
const modalSize = ref<(typeof modalSizes)[number] | null>(null)
</script>

<style scoped>
/* Showcase layout only: shared components and classes are shown as they are. */
.audit-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--color-bg-primary);
  border-bottom: var(--border-width-medium) solid var(--color-border-light);
  padding: var(--spacing-sm) var(--spacing-lg);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-md);
}

.audit-header h1 {
  font-size: var(--font-size-lg);
  margin: 0;
}

.theme-toggle {
  display: flex;
  gap: var(--spacing-sm);
}

.theme-toggle button {
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--border-radius-md);
  border: var(--border-width-medium) solid var(--color-border-medium);
  background: var(--color-surface);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.theme-toggle button.active {
  background: var(--color-primary);
  color: var(--color-white);
  border-color: var(--color-primary);
}

.audit-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  gap: var(--spacing-lg);
}

.audit-section {
  min-width: 0;
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  background: var(--color-bg-primary);
}

.audit-section--wide {
  grid-column: 1 / -1;
}

.section-title {
  margin: 0;
  padding: var(--spacing-sm) var(--spacing-md);
  font-size: var(--font-size-sm);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--color-text-secondary);
  background: var(--color-bg-tertiary);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
}

.section-body {
  padding: var(--spacing-md);
}

.caption {
  margin: var(--spacing-md) 0 var(--spacing-sm);
  font-size: var(--font-size-xs);
  font-family: monospace;
  color: var(--color-text-muted);
}

.caption:first-child {
  margin-top: 0;
}

/* The tinted band is the margin the frame leaves around a page. */
.dsa-frame {
  background: var(--color-primary-bg);
}

.dsa-frame > div > div {
  padding: var(--spacing-md);
  background: var(--color-bg-primary);
}

.dsa-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-sm);
}

.stack {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.token-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-md);
}

.token {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
}

.token-swatch {
  min-width: var(--spacing-xs);
  height: var(--spacing-xl);
  min-height: var(--spacing-xl);
  width: var(--spacing-3xl);
  border: var(--border-width-thin) solid var(--color-border-light);
  background: var(--color-bg-secondary);
  color: var(--color-text-primary);
}
</style>
