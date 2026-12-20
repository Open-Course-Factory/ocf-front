<template>
  <BaseModal
    :visible="visible"
    :title="plan ? t('planConfig.editTitle') : t('planConfig.createTitle')"
    :title-icon="plan ? Pencil : Plus"
    size="xlarge"
    @close="$emit('close')"
  >
    <div class="plan-config-form">
      <!-- Section 1: Plan Identity -->
      <section class="form-section">
        <h3 class="section-title">
          <IdCard :size="16" aria-hidden="true" />
          {{ t('planConfig.identitySection') }}
        </h3>

        <div class="form-grid">
          <div class="form-group">
            <label for="plan-name">{{ t('planConfig.name') }} <span class="required-mark">*</span></label>
            <input id="plan-name" v-model="formData.name" type="text" class="form-control" required />
          </div>

          <div class="form-group form-group-wide">
            <label for="plan-description">{{ t('planConfig.description') }}</label>
            <textarea id="plan-description" v-model="formData.description" class="form-control" rows="3" />
          </div>

          <div class="form-group">
            <label for="plan-price">{{ t('planConfig.priceAmount') }}</label>
            <input id="plan-price" v-model.number="formData.price_amount" type="number" class="form-control" min="0" />
          </div>

          <div class="form-group">
            <label for="plan-currency">{{ t('planConfig.currency') }}</label>
            <select id="plan-currency" v-model="formData.currency" class="form-control">
              <option value="eur">EUR</option>
              <option value="usd">USD</option>
            </select>
          </div>

          <div class="form-group">
            <label for="plan-interval">{{ t('planConfig.billingInterval') }}</label>
            <select id="plan-interval" v-model="formData.billing_interval" class="form-control">
              <option value="month">{{ t('planConfig.monthly') }}</option>
              <option value="year">{{ t('planConfig.yearly') }}</option>
            </select>
          </div>

          <div class="form-group">
            <label for="plan-role">{{ t('planConfig.requiredRole') }}</label>
            <input id="plan-role" v-model="formData.required_role" type="text" class="form-control" />
          </div>

          <div class="form-group">
            <label for="plan-priority">{{ t('planConfig.priority') }}</label>
            <input id="plan-priority" v-model.number="formData.priority" type="number" class="form-control" min="0" />
          </div>

          <div class="form-group">
            <div class="checkbox-wrapper">
              <input id="plan-active" v-model="formData.is_active" type="checkbox" class="form-checkbox" />
              <label for="plan-active" class="checkbox-label">{{ t('planConfig.isActive') }}</label>
            </div>
          </div>

          <div class="form-group">
            <div class="checkbox-wrapper">
              <input id="plan-catalog" v-model="formData.is_catalog" type="checkbox" class="form-checkbox" />
              <label for="plan-catalog" class="checkbox-label">{{ t('planConfig.isCatalog') }}</label>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 1.5: size capacity composer -->
      <section class="form-section">
        <h3 class="section-title">
          <Cpu :size="16" aria-hidden="true" />
          {{ t('planConfig.sizeCapacity.section') }}
        </h3>

        <div data-test="size-quota-composer" class="size-quota-composer">
          <p class="composer-subtitle">{{ t('planConfig.sizeCapacity.subtitle') }}</p>

          <div
            v-if="showNoBreakdownHint"
            data-test="size-quota-no-breakdown-hint"
            class="composer-hint"
          >
            <Info :size="16" aria-hidden="true" />
            {{ t('planConfig.sizeCapacity.noBreakdownHint', { cpu: formatMcpuAsVcpu(formData.max_cpu), ram: formData.max_memory_mb }) }}
          </div>

          <div data-test="size-quota-rows-list" class="size-quota-rows">
            <div
              v-for="(row, idx) in sizeRows"
              :key="idx"
              data-test="size-quota-row"
              class="size-quota-row"
            >
              <div class="row-field">
                <label :for="`size-row-${idx}-size`">{{ t('planConfig.sizeCapacity.rowSize') }}</label>
                <select
                  :id="`size-row-${idx}-size`"
                  v-model="row.size_key"
                  data-test="size-quota-size"
                  class="form-control"
                >
                  <option v-for="key in sizeCatalogKeys" :key="key" :value="key">
                    {{ key.toUpperCase() }}
                  </option>
                </select>
              </div>
              <div class="row-field">
                <label :for="`size-row-${idx}-count`">{{ t('planConfig.sizeCapacity.rowCount') }}</label>
                <input
                  :id="`size-row-${idx}-count`"
                  v-model.number="row.count"
                  data-test="size-quota-count"
                  type="number"
                  min="1"
                  class="form-control row-count-input"
                />
              </div>
              <button
                type="button"
                class="btn btn-icon btn-remove"
                data-test="size-quota-remove-row"
                :aria-label="t('planConfig.sizeCapacity.removeRow')"
                @click="removeRow(idx)"
              >
                <X :size="16" aria-hidden="true" />
              </button>
              <div v-if="row.count < 1" data-test="size-quota-row-validation" class="validation-message">
                {{ t('planConfig.validation.countPositive') }}
              </div>
            </div>

            <button
              type="button"
              class="btn btn-secondary btn-add-row"
              data-test="size-quota-add-row"
              @click="addRow"
            >
              <Plus :size="16" aria-hidden="true" />
              {{ t('planConfig.sizeCapacity.addRow') }}
            </button>

            <div
              v-if="!budgetIsPositive"
              data-test="size-quota-validation"
              class="validation-message validation-block"
            >
              <TriangleAlert :size="16" aria-hidden="true" />
              {{ t('planConfig.validation.budgetPositive') }}
            </div>

            <div v-if="sizeRows.length > 0" data-test="size-quota-preview" class="computed-preview">
              <h4>{{ t('planConfig.sizeCapacity.computedBudget') }}</h4>
              <div class="preview-values">
                <span class="preview-value">
                  <Cpu :size="16" aria-hidden="true" />
                  {{ t('planConfig.sizeCapacity.cpuValue', { n: formatMcpuAsVcpu(computedBudget.max_cpu) }) }}
                </span>
                <span class="preview-value">
                  <MemoryStick :size="16" aria-hidden="true" />
                  {{ t('planConfig.sizeCapacity.ramValue', { n: ramGiB }) }}
                </span>
              </div>
              <p class="computed-preview-hint">{{ t('planConfig.sizeCapacity.computedBudgetHint') }}</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 1.6: Supervision & backend routing (dedicated columns) -->
      <section class="form-section">
        <h3 class="section-title">
          <Eye :size="16" aria-hidden="true" />
          {{ t('planConfig.supervisionSection') }}
        </h3>

        <div class="form-grid">
          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-supervision"
                v-model="formData.session_supervision_enabled"
                data-test="plan-supervision-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-supervision" class="checkbox-label">
                {{ t('planConfig.sessionSupervisionEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.sessionSupervisionHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-port-exposure"
                v-model="formData.port_exposure_enabled"
                data-test="plan-port-exposure-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-port-exposure" class="checkbox-label">
                {{ t('planConfig.portExposureEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.portExposureHint') }}</p>
            <label for="plan-port-exposure-ttl" class="field-hint">{{ t('planConfig.portExposureTtl') }}</label>
            <input
              id="plan-port-exposure-ttl"
              v-model.number="formData.port_exposure_ttl_minutes"
              data-test="plan-port-exposure-ttl"
              type="number"
              class="form-control"
              min="1"
              :disabled="!formData.port_exposure_enabled"
            />
          </div>

          <div class="form-group form-group-wide">
            <label for="plan-local-machines">{{ t('planConfig.localMachines') }}</label>
            <select
              id="plan-local-machines"
              v-model="formData.local_machines"
              data-test="plan-local-machines"
              class="form-control"
            >
              <option value="off">{{ t('planConfig.localMachinesOff') }}</option>
              <option value="allowed">{{ t('planConfig.localMachinesAllowed') }}</option>
              <option value="by_account_default">{{ t('planConfig.localMachinesByAccountDefault') }}</option>
            </select>
            <p class="field-hint">{{ t('planConfig.localMachinesHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-lab-authoring"
                v-model="formData.lab_authoring_enabled"
                data-test="plan-lab-authoring-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-lab-authoring" class="checkbox-label">
                {{ t('planConfig.labAuthoringEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.labAuthoringHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-machine-templates"
                v-model="formData.machine_templates_enabled"
                data-test="plan-machine-templates-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-machine-templates" class="checkbox-label">
                {{ t('planConfig.machineTemplatesEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.machineTemplatesHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-group-management"
                v-model="formData.group_management_enabled"
                data-test="plan-group-management-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-group-management" class="checkbox-label">
                {{ t('planConfig.groupManagementEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.groupManagementHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-network-access"
                v-model="formData.network_access_enabled"
                data-test="plan-network-access-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-network-access" class="checkbox-label">
                {{ t('planConfig.networkAccessEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.networkAccessHint') }}</p>
          </div>

          <div class="form-group form-group-wide">
            <div class="checkbox-wrapper">
              <input
                id="plan-data-persistence"
                v-model="formData.data_persistence_enabled"
                data-test="plan-data-persistence-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-data-persistence" class="checkbox-label">
                {{ t('planConfig.dataPersistenceEnabled') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.dataPersistenceHint') }}</p>
          </div>

          <div class="form-group form-group-wide ocf-seat-pricing">
            <h4 class="section-title">{{ t('planConfig.seatPricing.section') }}</h4>

            <div class="checkbox-wrapper">
              <input
                id="plan-bulk-purchasable"
                v-model="formData.bulk_purchasable"
                data-test="plan-bulk-purchasable-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-bulk-purchasable" class="checkbox-label">
                {{ t('planConfig.seatPricing.bulkPurchasable') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.seatPricing.bulkPurchasableHint') }}</p>

            <div class="checkbox-wrapper ocf-tiered-toggle">
              <input
                id="plan-use-tiered"
                v-model="formData.use_tiered_pricing"
                data-test="plan-use-tiered-toggle"
                type="checkbox"
                class="form-checkbox"
              />
              <label for="plan-use-tiered" class="checkbox-label">
                {{ t('planConfig.seatPricing.useTiered') }}
              </label>
            </div>
            <p class="field-hint">{{ t('planConfig.seatPricing.useTieredHint') }}</p>

            <div v-if="formData.use_tiered_pricing" class="ocf-bracket-editor">
              <div
                v-for="(bracket, index) in pricingTiers"
                :key="index"
                class="ocf-bracket-row"
                data-test="plan-bracket-row"
              >
                <div class="row-field">
                  <label :for="`bracket-from-${index}`">{{ t('planConfig.seatPricing.bracketFrom') }}</label>
                  <input
                    :id="`bracket-from-${index}`"
                    v-model.number="bracket.min_quantity"
                    type="number"
                    min="1"
                    class="row-count-input"
                  />
                </div>
                <div class="row-field">
                  <label :for="`bracket-to-${index}`">{{ t('planConfig.seatPricing.bracketTo') }}</label>
                  <input
                    :id="`bracket-to-${index}`"
                    v-model.number="bracket.max_quantity"
                    type="number"
                    min="0"
                    class="row-count-input"
                    :title="t('planConfig.seatPricing.bracketToUnlimited')"
                  />
                </div>
                <div class="row-field">
                  <label :for="`bracket-unit-${index}`">{{ t('planConfig.seatPricing.bracketUnit') }}</label>
                  <input
                    :id="`bracket-unit-${index}`"
                    v-model.number="bracket.unit_amount"
                    type="number"
                    min="0"
                    class="row-count-input"
                  />
                </div>
                <button
                  type="button"
                  class="btn-icon"
                  :aria-label="t('planConfig.seatPricing.removeBracket')"
                  :title="t('planConfig.seatPricing.removeBracket')"
                  data-test="plan-bracket-remove"
                  @click="removeBracket(index)"
                >
                  ×
                </button>
              </div>

              <button
                type="button"
                class="btn-add-row"
                data-test="plan-bracket-add"
                @click="addBracket"
              >
                + {{ t('planConfig.seatPricing.addBracket') }}
              </button>

              <!-- Reserved region: the preview swaps between loading, empty, error
                   and table states as the admin types, and must never push the
                   save button around while doing so. -->
              <div class="ocf-bracket-preview" data-test="plan-bracket-preview">
                <h5>{{ t('planConfig.seatPricing.previewTitle') }}</h5>

                <p v-if="previewLoading" class="ocf-preview-state">
                  {{ t('planConfig.seatPricing.previewLoading') }}
                </p>
                <p v-else-if="previewFailed" class="ocf-preview-state ocf-preview-error">
                  {{ t('planConfig.seatPricing.previewError') }}
                </p>
                <p v-else-if="previewPoints.length === 0" class="ocf-preview-state">
                  {{ t('planConfig.seatPricing.previewEmpty') }}
                </p>
                <table v-else class="ocf-preview-table">
                  <thead>
                    <tr>
                      <th scope="col">{{ t('planConfig.seatPricing.previewQuantity') }}</th>
                      <th scope="col">{{ t('planConfig.seatPricing.previewTotal') }}</th>
                      <th scope="col">{{ t('planConfig.seatPricing.previewPerUnit') }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="point in previewPoints" :key="point.quantity">
                      <td>{{ point.quantity }}</td>
                      <td>{{ (point.total / 100).toFixed(2) }}</td>
                      <td>{{ point.per_unit.toFixed(2) }}</td>
                    </tr>
                  </tbody>
                </table>

                <p v-if="firstDiscountAt" class="ocf-preview-note" role="status">
                  {{ t('planConfig.seatPricing.firstDiscountAt', { n: firstDiscountAt }) }}
                </p>
                <p class="field-hint">{{ t('planConfig.seatPricing.previewHint') }}</p>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="plan-default-backend">{{ t('planConfig.defaultBackend') }}</label>
            <select
              v-if="backendPickerAvailable"
              id="plan-default-backend"
              v-model="formData.default_backend"
              data-test="plan-default-backend"
              class="form-control"
            >
              <option value="">{{ t('planConfig.platformDefaultOption') }}</option>
              <option v-for="backend in defaultBackendOptions" :key="backend.id" :value="backend.id">
                {{ backend.name }}
              </option>
            </select>
            <input
              v-else
              id="plan-default-backend"
              v-model="formData.default_backend"
              data-test="plan-default-backend"
              type="text"
              class="form-control"
            />
            <p class="field-hint">{{ t('planConfig.defaultBackendHint') }}</p>
          </div>

          <div class="form-group">
            <fieldset v-if="backendPickerAvailable" class="backend-fieldset">
              <legend>{{ t('planConfig.allowedBackends') }}</legend>
              <div class="backend-checkbox-list">
                <div
                  v-for="option in allowedBackendOptions"
                  :key="option.id"
                  class="checkbox-wrapper"
                >
                  <input
                    :id="`allowed-backend-${option.id}`"
                    v-model="selectedAllowedBackends"
                    :value="option.id"
                    data-test="plan-allowed-backend-option"
                    type="checkbox"
                    class="form-checkbox"
                  />
                  <label :for="`allowed-backend-${option.id}`" class="checkbox-label">
                    {{ option.name }}
                  </label>
                </div>
                <p v-if="allowedBackendOptions.length === 0" class="field-hint">
                  {{ t('planConfig.noBackendsAvailable') }}
                </p>
              </div>
              <p class="field-hint">{{ t('planConfig.allowedBackendsPickerHint') }}</p>
            </fieldset>
            <template v-else>
              <label for="plan-allowed-backends">{{ t('planConfig.allowedBackends') }}</label>
              <textarea
                id="plan-allowed-backends"
                v-model="allowedBackendsText"
                data-test="plan-allowed-backends"
                class="form-control"
                rows="3"
              />
              <p class="field-hint">{{ t('planConfig.allowedBackendsHint') }}</p>
            </template>
          </div>
        </div>
      </section>

      <!-- Section 3: Stripe Info (read-only, edit mode only) -->
      <section v-if="plan" class="form-section">
        <h3 class="section-title">
          <i class="fab fa-stripe-s"></i>
          {{ t('planConfig.stripeSection') }}
        </h3>
        <div class="stripe-info">
          <div class="form-group">
            <label>{{ t('planConfig.stripeProductId') }}</label>
            <input :value="plan.stripe_product_id || '-'" type="text" class="form-control" readonly disabled />
          </div>
          <div class="form-group">
            <label>{{ t('planConfig.stripePriceId') }}</label>
            <input :value="plan.stripe_price_id || '-'" type="text" class="form-control" readonly disabled />
          </div>
        </div>
      </section>
    </div>

    <template #footer>
      <button class="btn btn-secondary" @click="$emit('close')">
        <Ban :size="16" aria-hidden="true" />
        {{ t('planConfig.cancel') }}
      </button>
      <button
        class="btn btn-primary"
        :disabled="!isFormValid"
        data-test="plan-save-button"
        @click="handleSave"
      >
        <Save :size="16" aria-hidden="true" />
        {{ plan ? t('planConfig.save') : t('planConfig.create') }}
      </button>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { Ban, Cpu, Eye, IdCard, Info, MemoryStick, Pencil, Plus, Save, TriangleAlert, X } from 'lucide-vue-next'
import { reactive, ref, watch, computed } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import BaseModal from './BaseModal.vue'
import { CANONICAL_SIZE_CATALOG, computeMaxFromRows, type SizeQuotaRow } from '../../utils/quotaFormatters'
import { formatMcpuAsVcpu } from '../../utils/formatters'
import { terminalService } from '../../services/domain/terminal/terminalService'
import { useSubscriptionPlansStore } from '../../stores/subscriptionPlans'
import type { LocalMachinesSetting } from '../../types/subscription'
import type { Backend } from '../../types/terminal'

const plansStore = useSubscriptionPlansStore()

const { t } = useTranslations({
  en: {
    planConfig: {
      createTitle: 'Create Plan',
      editTitle: 'Edit Plan',
      identitySection: 'Plan Identity',
      supervisionSection: 'Capabilities & backend routing',
      sessionSupervisionEnabled: 'Session supervision (trainer)',
      sessionSupervisionHint: 'Gates the live class wall and take-hand for trainers.',
      portExposureEnabled: 'Public port exposure',
      portExposureHint: 'Lets learners publish a port of their session at a public URL.',
      portExposureTtl: 'Lifetime of an exposed URL (minutes) — to check one’s own work, not to share links',
      localMachines: 'Machines in the learner\'s browser',
      localMachinesOff: 'Off: every lab runs in a container',
      localMachinesAllowed: 'Allowed for labs set to run in the browser',
      localMachinesByAccountDefault: 'Also for labs whose machine depends on the plan',
      localMachinesHint: 'A lab can run on a machine inside the learner\'s browser tab instead of a container. The platform switch "Local machines" must be on too.',
      labAuthoringEnabled: 'Lab writing',
      labAuthoringHint: 'From the teacher role up, members can write labs: the lab editor, imports and copies. Without it, they run labs only. Labs already written keep running either way.',
      machineTemplatesEnabled: 'Machine templates',
      machineTemplatesHint: 'From the teacher role up, members can build reusable machine templates for their organization\'s labs. The platform switch "Machine templates" must be on too. Labs that already use a template keep running either way.',
      groupManagementEnabled: 'Group management',
      groupManagementHint: 'Lets plan holders create and manage learner groups.',
      networkAccessEnabled: 'Network access',
      networkAccessHint: 'Lets sessions on this plan reach the outside network. Off by default for a sandboxed terminal.',
      dataPersistenceEnabled: 'Data persistence',
      dataPersistenceHint: 'Lets learners keep their files between sessions, including persistent sessions. Off by default: each session starts clean.',
      defaultBackend: 'Default backend',
      defaultBackendHint: 'Backend used when the organization has no backend configured (empty = platform default).',
      platformDefaultOption: 'Platform default',
      allowedBackends: 'Allowed backends',
      allowedBackendsHint: 'One backend per line (empty = all backends allowed).',
      allowedBackendsPickerHint: 'Tick the backends this plan may use (none ticked = all backends allowed).',
      noBackendsAvailable: 'No backends available.',
      stripeSection: 'Stripe Information',
      name: 'Plan Name',
      description: 'Description',
      priceAmount: 'Price (cents)',
      currency: 'Currency',
      billingInterval: 'Billing Interval',
      monthly: 'Monthly',
      yearly: 'Yearly',
      requiredRole: 'Required Role',
      priority: 'Priority',
      isActive: 'Active',
      isCatalog: 'Listed in catalog',
      stripeProductId: 'Stripe Product ID',
      stripePriceId: 'Stripe Price ID',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      seatPricing: {
        section: 'Seat pricing',
        bulkPurchasable: 'Sellable as seats',
        bulkPurchasableHint:
          'Lets a trainer buy licences of this plan for learners. Independent of catalog visibility — a learner seat is normally left out of the catalog yet sellable.',
        useTiered: 'Volume pricing (graduated brackets)',
        useTieredHint:
          'Brackets stack: 20 units under 1-10 @ 9.00 then 11+ @ 7.00 cost 10x9.00 + 10x7.00, not 20x7.00.',
        bracketFrom: 'From',
        bracketTo: 'To',
        bracketUnit: 'Unit price (cents)',
        bracketToUnlimited: '0 = no upper limit',
        addBracket: 'Add bracket',
        removeBracket: 'Remove this bracket',
        previewTitle: 'What these brackets produce',
        previewHint: 'Computed by the server, so this is exactly what a customer would be charged.',
        previewQuantity: 'Quantity',
        previewTotal: 'Total',
        previewPerUnit: 'Per unit',
        previewLoading: 'Computing…',
        previewError: 'Could not compute the preview.',
        previewEmpty: 'Add a bracket to see what it produces.',
        firstDiscountAt:
          'No discount applies below {n} units — every smaller order pays the first bracket price. Check that against the order sizes you actually expect.'
      },
      sizeCapacity: {
        section: 'Size capacity',
        subtitle: 'Learners can use this capacity freely — mix any way they want',
        rowSize: 'Size',
        rowCount: 'Count',
        addRow: 'Add row',
        removeRow: 'Remove',
        computedBudget: 'Computed budget',
        computedBudgetHint: 'Total capacity learners get — they split it however they want, not a fixed bundle.',
        cpuValue: '{n} vCPU',
        ramValue: '{n} GiB',
        noBreakdownHint: "This plan's current capacity is {cpu} vCPU / {ram} MiB (no size breakdown stored). Add rows to redefine the capacity."
      },
      validation: {
        budgetPositive: 'CPU and RAM capacity must both be greater than zero — add at least one size row',
        countPositive: 'Count must be at least 1'
      }
    }
  },
  fr: {
    planConfig: {
      createTitle: 'Creer un Plan',
      editTitle: 'Modifier le Plan',
      identitySection: 'Identite du Plan',
      supervisionSection: 'Fonctionnalités et routage backend',
      sessionSupervisionEnabled: 'Supervision des sessions (formateur)',
      sessionSupervisionHint: 'Active le mur de classe en direct et la reprise en main pour les formateurs.',
      portExposureEnabled: 'Exposition publique de ports',
      portExposureHint: 'Permet aux apprenants de publier un port de leur session sur une URL publique.',
      portExposureTtl: 'Durée de vie d’une URL exposée (minutes) — pour vérifier son travail, pas pour partager des liens',
      localMachines: 'Machines dans le navigateur de l\'apprenant',
      localMachinesOff: 'Désactivé : chaque lab s\'exécute dans un conteneur',
      localMachinesAllowed: 'Autorisé pour les labs réglés pour le navigateur',
      localMachinesByAccountDefault: 'Aussi pour les labs dont la machine dépend de l\'abonnement',
      localMachinesHint: 'Un lab peut s\'exécuter sur une machine dans l\'onglet du navigateur de l\'apprenant au lieu d\'un conteneur. L\'interrupteur de la plateforme "Machines locales" doit aussi être activé.',
      labAuthoringEnabled: 'Création de labs',
      labAuthoringHint: 'À partir du rôle enseignant, les membres peuvent écrire des labs\u00a0: l\'éditeur de labs, les imports et les copies. Sans cette option, ils lancent des labs seulement. Les labs déjà écrits continuent de fonctionner dans tous les cas.',
      machineTemplatesEnabled: 'Templates de machines',
      machineTemplatesHint: 'À partir du rôle enseignant, les membres peuvent créer des templates de machines réutilisables pour les labs de leur organisation. L\'interrupteur de la plateforme "Templates de machines" doit aussi être activé. Les labs qui utilisent déjà un template continuent de fonctionner dans tous les cas.',
      groupManagementEnabled: 'Gestion des groupes',
      groupManagementHint: 'Permet aux titulaires du forfait de créer et gérer des groupes d\'apprenants.',
      networkAccessEnabled: 'Accès réseau',
      networkAccessHint: 'Permet aux sessions de ce forfait d\'accéder au réseau extérieur. Désactivé par défaut pour un terminal confiné.',
      dataPersistenceEnabled: 'Persistance des données',
      dataPersistenceHint: 'Permet aux apprenants de conserver leurs fichiers d\'une session à l\'autre, sessions persistantes comprises. Désactivé par défaut : chaque session repart de zéro.',
      defaultBackend: 'Backend par défaut',
      defaultBackendHint: "Backend utilisé quand l'organisation n'a pas de backend configuré (vide = défaut plateforme).",
      platformDefaultOption: 'Défaut plateforme',
      allowedBackends: 'Backends autorisés',
      allowedBackendsHint: 'Un backend par ligne (vide = tous les backends autorisés).',
      allowedBackendsPickerHint: 'Cochez les backends que ce forfait peut utiliser (aucun coché = tous les backends autorisés).',
      noBackendsAvailable: 'Aucun backend disponible.',
      stripeSection: 'Informations Stripe',
      name: 'Nom du Plan',
      description: 'Description',
      priceAmount: 'Prix (centimes)',
      currency: 'Devise',
      billingInterval: 'Intervalle de Facturation',
      monthly: 'Mensuel',
      yearly: 'Annuel',
      requiredRole: 'Role Requis',
      priority: 'Priorite',
      isActive: 'Actif',
      isCatalog: 'Visible dans le catalogue',
      stripeProductId: 'ID Produit Stripe',
      stripePriceId: 'ID Prix Stripe',
      cancel: 'Annuler',
      save: 'Enregistrer',
      create: 'Creer',
      seatPricing: {
        section: 'Tarification des sièges',
        bulkPurchasable: 'Vendable en sièges',
        bulkPurchasableHint:
          "Permet à un formateur d'acheter des licences de ce plan pour ses apprenants. Indépendant de la visibilité au catalogue — un siège apprenant est normalement absent du catalogue tout en restant vendable.",
        useTiered: 'Tarification dégressive (paliers cumulés)',
        useTieredHint:
          'Les paliers se cumulent : 20 unités avec 1-10 à 9,00 puis 11+ à 7,00 coûtent 10x9,00 + 10x7,00, et non 20x7,00.',
        bracketFrom: 'À partir de',
        bracketTo: "Jusqu'à",
        bracketUnit: 'Prix unitaire (centimes)',
        bracketToUnlimited: '0 = sans limite haute',
        addBracket: 'Ajouter un palier',
        removeBracket: 'Supprimer ce palier',
        previewTitle: 'Ce que produisent ces paliers',
        previewHint: 'Calculé par le serveur : c\'est exactement ce qui sera facturé au client.',
        previewQuantity: 'Quantité',
        previewTotal: 'Total',
        previewPerUnit: 'Prix unitaire',
        previewLoading: 'Calcul en cours…',
        previewError: 'Impossible de calculer l\'aperçu.',
        previewEmpty: 'Ajoutez un palier pour voir ce qu\'il produit.',
        firstDiscountAt:
          'Aucune remise en dessous de {n} unités — toute commande plus petite paie le prix du premier palier. À confronter aux tailles de commande que vous attendez réellement.'
      },
      sizeCapacity: {
        section: 'Capacite par taille',
        subtitle: 'Les apprenants pourront utiliser cette capacite librement — la repartir comme ils veulent',
        rowSize: 'Taille',
        rowCount: 'Nombre',
        addRow: 'Ajouter une ligne',
        removeRow: 'Supprimer',
        computedBudget: 'Budget calcule',
        computedBudgetHint: 'Capacite totale dont disposent les apprenants — ils la repartissent librement, ce n est pas un assortiment fige.',
        cpuValue: '{n} vCPU',
        ramValue: '{n} Gio',
        noBreakdownHint: "La capacite actuelle de ce forfait est {cpu} vCPU / {ram} MiB (pas de repartition en tailles enregistree). Ajoutez des lignes pour redefinir la capacite."
      },
      validation: {
        budgetPositive: 'La capacite CPU et RAM doit etre superieure a zero — ajoutez au moins une ligne de taille',
        countPositive: "Le nombre doit etre d'au moins 1"
      }
    }
  }
})

const props = defineProps<{
  visible: boolean
  plan: any | null
}>()

const emit = defineEmits<{
  save: [data: any]
  close: []
}>()

const formData = reactive({
  name: '',
  description: '',
  price_amount: 0,
  currency: 'eur',
  billing_interval: 'month',
  required_role: '',
  priority: 0,
  is_active: true,
  is_catalog: true,
  max_cpu: 0,
  max_memory_mb: 0,
  session_supervision_enabled: false,
  port_exposure_enabled: false,
  port_exposure_ttl_minutes: 60,
  local_machines: 'off' as LocalMachinesSetting,
  machine_templates_enabled: false,
  lab_authoring_enabled: false,
  group_management_enabled: false,
  network_access_enabled: false,
  data_persistence_enabled: false,
  bulk_purchasable: false,
  use_tiered_pricing: false,
  default_backend: ''
})

// Graduated bracket ladder. Kept outside formData because it is a list the admin
// edits row by row, like sizeRows, rather than a scalar field.
type PricingBracket = { min_quantity: number; max_quantity: number; unit_amount: number }
const pricingTiers = reactive<PricingBracket[]>([])

// The quantities the preview is computed at, derived from the ladder's own
// boundaries: one unit below and one unit at each edge, so every bracket is
// exercised where it actually changes.
//
// A fixed list cannot do this. The monthly seat ladder is denominated in seats
// and the day pack in learner-days, so boundaries at 5/15 and at 30/60 need
// completely different probes — a seat-shaped list would never cross a pack
// boundary and the preview would show one flat price for a perfectly good ladder.
const previewQuantities = computed<number[]>(() => {
  const points = new Set<number>([1])
  for (const bracket of pricingTiers) {
    if (bracket.min_quantity > 1) {
      points.add(bracket.min_quantity - 1)
      points.add(bracket.min_quantity)
    }
    if (bracket.max_quantity > 0) {
      points.add(bracket.max_quantity)
      points.add(bracket.max_quantity + 1)
    }
  }
  return [...points].filter(n => n > 0).sort((a, b) => a - b).slice(0, 12)
})

const previewPoints = ref<Array<{ quantity: number; total: number; per_unit: number; tier_breakdown?: unknown[] }>>([])
const previewLoading = ref(false)
const previewFailed = ref(false)

// The smallest order that gets any discount at all — one unit past the first
// bracket. Null when the ladder is flat, so there is nothing to say.
//
// This replaces an earlier "no previewed quantity crosses a bracket" check, which
// was unsound once the probe quantities became boundary-derived: probes taken AT
// the boundaries always cross, so the check could never fire. Worse, the two ideas
// pull in opposite directions — a useful preview probes where the price changes,
// while "will real customers ever get a discount?" needs realistic order sizes,
// and this modal cannot know what a realistic order is for an arbitrary unit.
//
// Stating the fact sidesteps that entirely: the admin knows their own order sizes
// and can judge "no discount below 31" far better than a hard-coded guess could.
const firstDiscountAt = computed<number | null>(() => {
  if (pricingTiers.length < 2) return null
  const first = pricingTiers[0]
  if (!first || first.max_quantity <= 0) return null
  return first.max_quantity + 1
})

let previewToken = 0

// Prices the current ladder server-side. Never computed locally: graduated
// pricing lives in exactly one place (ocf-core GraduatedCost) and a second
// implementation here would drift from what customers are actually charged.
async function refreshPreview() {
  if (!formData.use_tiered_pricing || pricingTiers.length === 0) {
    previewPoints.value = []
    previewFailed.value = false
    return
  }

  const token = ++previewToken
  previewLoading.value = true
  previewFailed.value = false
  try {
    const result = await plansStore.previewProspectivePricing({
      tiers: pricingTiers.map(t => ({ ...t })),
      flat_amount: formData.price_amount,
      currency: formData.currency,
      quantities: previewQuantities.value
    })
    // Ignore a response that a later edit has already superseded.
    if (token !== previewToken) return
    previewPoints.value = Array.isArray(result?.points) ? result.points : []
  } catch {
    if (token !== previewToken) return
    previewPoints.value = []
    previewFailed.value = true
  } finally {
    if (token === previewToken) previewLoading.value = false
  }
}

function addBracket() {
  const last = pricingTiers[pricingTiers.length - 1]
  const from = last && last.max_quantity > 0 ? last.max_quantity + 1 : 1
  pricingTiers.push({ min_quantity: from, max_quantity: 0, unit_amount: formData.price_amount || 0 })
  refreshPreview()
}

function removeBracket(index: number) {
  pricingTiers.splice(index, 1)
  refreshPreview()
}

// Recompute as the admin types, debounced: each keystroke in a bracket field
// would otherwise be a request, and the answer only matters once they pause.
let previewDebounce: ReturnType<typeof setTimeout> | undefined
watch(
  () => [formData.use_tiered_pricing, formData.price_amount, JSON.stringify(pricingTiers)],
  () => {
    if (previewDebounce) clearTimeout(previewDebounce)
    previewDebounce = setTimeout(refreshPreview, 300)
  }
)

// Backend routing is normally driven by a picker fed from
// terminalService.getBackends(): a <select> for the default backend and a
// checkbox list for allowed_backends. If that call fails the modal falls back
// to the free-text controls below so admins are never blocked.
const backends = ref<Backend[]>([])
const backendPickerAvailable = ref(false)
const selectedAllowedBackends = ref<string[]>([])

// Options for the default-backend select: every known backend, plus the plan's
// saved default when it no longer exists in the fetched list, so opening and
// saving an old plan never silently drops (or overwrites) the routing rule.
const defaultBackendOptions = computed<Array<{ id: string; name: string }>>(() => {
  const options = backends.value.map(b => ({ id: b.id, name: b.name }))
  const saved = formData.default_backend
  if (saved && !options.some(o => o.id === saved)) {
    options.push({ id: saved, name: saved })
  }
  return options
})

// Options for the allowed-backends checkbox list: every known backend, plus any
// id saved on the plan that no longer exists in the list, so opening and saving
// an old plan never silently drops a routing rule.
const allowedBackendOptions = computed<Array<{ id: string; name: string }>>(() => {
  const options = backends.value.map(b => ({ id: b.id, name: b.name }))
  const known = new Set(options.map(o => o.id))
  for (const id of selectedAllowedBackends.value) {
    if (!known.has(id)) {
      options.push({ id, name: id })
    }
  }
  return options
})

// Fallback free-text mode only: allowed_backends edited as newline-separated
// text and parsed into a string[] on save.
const allowedBackendsText = ref('')

async function loadBackends() {
  try {
    backends.value = await terminalService.getBackends()
    backendPickerAvailable.value = true
  } catch {
    // Backend outage — keep the free-text fallback so the editor stays usable.
    backends.value = []
    backendPickerAvailable.value = false
  }
}

// Size-quota composer state — the only way to set a plan's capacity.
const sizeRows = reactive<SizeQuotaRow[]>([{ size_key: 'l', count: 1 }])
const sizeCatalogKeys = Object.keys(CANONICAL_SIZE_CATALOG)

// Hint shown when populating an existing plan that has a raw budget but
// no size-row breakdown to reconstruct (the backend stores only the sum).
// The admin can keep the existing budget by leaving the composer empty,
// or redefine it by adding rows.
const showNoBreakdownHint = ref(false)

const computedBudget = computed(() => computeMaxFromRows(sizeRows))

// The budget that will be saved: the composer rows when the admin filled any,
// otherwise the plan's existing raw budget (preserve-existing case).
const resolvedBudget = computed(() =>
  sizeRows.length > 0
    ? computedBudget.value
    : { max_cpu: formData.max_cpu, max_memory_mb: formData.max_memory_mb }
)

// Mirrors ocf-core's SubscriptionPlan.MissingBudgetAxes (enforced by
// subscriptionPlanValidationHook): a plan needs max_cpu > 0 AND
// max_memory_mb > 0. Same rule on both sides — change them together.
const budgetIsPositive = computed(
  () => resolvedBudget.value.max_cpu > 0 && resolvedBudget.value.max_memory_mb > 0
)
const ramGiB = computed(() => {
  const mb = computedBudget.value.max_memory_mb
  if (mb === 0) return 0
  // Round to one decimal to avoid floating-point noise (2048 MiB = 2 GiB exactly).
  return Math.round((mb / 1024) * 10) / 10
})

function addRow() {
  sizeRows.push({ size_key: 'l', count: 1 })
}

function removeRow(index: number) {
  sizeRows.splice(index, 1)
}

const isFormValid = computed(() => {
  // Every row must be well-formed, and whatever budget results — the rows, or
  // the untouched existing budget — must be positive on both axes.
  if (sizeRows.some(r => !r.size_key || r.count < 1)) return false
  return budgetIsPositive.value
})

function populateFromPlan(plan: any) {
  formData.name = plan.name || ''
  formData.description = plan.description || ''
  formData.price_amount = plan.price_amount || 0
  formData.currency = plan.currency || 'eur'
  formData.billing_interval = plan.billing_interval || 'month'
  formData.required_role = plan.required_role || ''
  formData.priority = plan.priority || 0
  formData.is_active = plan.is_active !== false
  formData.is_catalog = plan.is_catalog !== false

  // Budget fields.
  formData.max_cpu = typeof plan.max_cpu === 'number' ? plan.max_cpu : 0
  formData.max_memory_mb = typeof plan.max_memory_mb === 'number' ? plan.max_memory_mb : 0

  // Capability toggles + backend routing (dedicated columns).
  formData.session_supervision_enabled = plan.session_supervision_enabled === true
  formData.group_management_enabled = plan.group_management_enabled === true
  formData.network_access_enabled = plan.network_access_enabled === true
  formData.data_persistence_enabled = plan.data_persistence_enabled === true
  formData.port_exposure_enabled = plan.port_exposure_enabled === true
  formData.port_exposure_ttl_minutes = plan.port_exposure_ttl_minutes || 60
  formData.local_machines = plan.local_machines || 'off'
  formData.machine_templates_enabled = plan.machine_templates_enabled === true
  formData.lab_authoring_enabled = plan.lab_authoring_enabled === true
  formData.bulk_purchasable = plan.bulk_purchasable === true

  // Seat pricing ladder.
  formData.use_tiered_pricing = plan.use_tiered_pricing === true
  pricingTiers.splice(0, pricingTiers.length)
  if (Array.isArray(plan.pricing_tiers)) {
    for (const tier of plan.pricing_tiers) {
      pricingTiers.push({
        min_quantity: Number(tier?.min_quantity) || 0,
        max_quantity: Number(tier?.max_quantity) || 0,
        unit_amount: Number(tier?.unit_amount) || 0
      })
    }
  }
  formData.default_backend = plan.default_backend || ''
  const savedAllowed = Array.isArray(plan.allowed_backends) ? plan.allowed_backends : []
  selectedAllowedBackends.value = [...savedAllowed]
  allowedBackendsText.value = savedAllowed.join('\n')

  // Reset the size-quota composer. We can't reconstruct the original rows
  // because the backend stores only the computed max — so when populating
  // an existing plan we show an empty composer plus a hint describing the
  // current capacity. Admins can add rows to redefine the capacity, or
  // leave the composer empty to keep the existing budget unchanged. A plan
  // whose stored budget is not positive (pre-validation data) gets no hint:
  // the validation message asks for rows and save stays disabled.
  sizeRows.splice(0, sizeRows.length)
  showNoBreakdownHint.value = budgetIsPositive.value

  refreshPreview()
}

function resetForm() {
  formData.name = ''
  formData.description = ''
  formData.price_amount = 0
  formData.currency = 'eur'
  formData.billing_interval = 'month'
  formData.required_role = ''
  formData.priority = 0
  formData.is_active = true
  formData.is_catalog = true
  formData.max_cpu = 0
  formData.max_memory_mb = 0
  formData.session_supervision_enabled = false
  formData.port_exposure_enabled = false
  formData.port_exposure_ttl_minutes = 60
  formData.local_machines = 'off'
  formData.machine_templates_enabled = false
  formData.lab_authoring_enabled = false
  formData.group_management_enabled = false
  formData.network_access_enabled = false
  formData.data_persistence_enabled = false
  formData.bulk_purchasable = false
  formData.use_tiered_pricing = false
  formData.default_backend = ''
  pricingTiers.splice(0, pricingTiers.length)
  previewPoints.value = []
  previewFailed.value = false
  selectedAllowedBackends.value = []
  allowedBackendsText.value = ''
  sizeRows.splice(0, sizeRows.length, { size_key: 'l', count: 1 })
  showNoBreakdownHint.value = false
}

// Dedicated capability columns that no longer have an editor in this modal
// (the plan_features catalog section was removed) are preserved from the
// existing plan so an edit-and-save round-trips them unchanged; new plans
// default to 0 / false.
function preservedNumber(planField: string): number {
  if (props.plan && typeof (props.plan as any)[planField] === 'number') {
    return (props.plan as any)[planField]
  }
  return 0
}

function preservedBoolean(planField: string): boolean {
  if (props.plan && typeof (props.plan as any)[planField] === 'boolean') {
    return (props.plan as any)[planField]
  }
  return false
}

function handleSave() {
  if (!isFormValid.value) return

  // The size-rows composer is the single source of truth for capacity.
  // When the admin opened an existing plan and left the composer empty
  // (preserve-existing-budget case), keep the plan's current max_cpu /
  // max_memory_mb so unchanged plans round-trip safely.
  const planData: any = {
    ...formData,
    max_cpu: resolvedBudget.value.max_cpu,
    max_memory_mb: resolvedBudget.value.max_memory_mb,
    // The ladder rides alongside use_tiered_pricing (spread above). Sent even
    // when tiering is off, so turning it off and saving clears the brackets
    // rather than leaving an invisible ladder on the row.
    pricing_tiers: formData.use_tiered_pricing ? pricingTiers.map(t => ({ ...t })) : [],
    // Capability columns without an editor here — preserved from the plan.
    max_session_duration_minutes: preservedNumber('max_session_duration_minutes'),
    data_persistence_gb: preservedNumber('data_persistence_gb'),
    command_history_retention_days: preservedNumber('command_history_retention_days'),
    max_persistent_sessions: preservedNumber('max_persistent_sessions'),
    persistent_sessions_enabled: preservedBoolean('persistent_sessions_enabled'),
    // Supervision, group management, network access, data persistence +
    // backend routing (dedicated columns). session_supervision_enabled,
    // group_management_enabled, network_access_enabled,
    // data_persistence_enabled and default_backend
    // ride along via the formData spread above. allowed_backends comes from the
    // checked picker boxes, or the newline-separated textarea in fallback mode.
    allowed_backends: backendPickerAvailable.value
      ? [...selectedAllowedBackends.value]
      : allowedBackendsText.value
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean)
  }

  if (props.plan) {
    planData.id = props.plan.id
  }

  emit('save', planData)
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    // Load the backend list once per open so the picker reflects the current
    // catalog; falls back to free text if the call fails.
    loadBackends()
    if (props.plan) {
      populateFromPlan(props.plan)
    } else {
      resetForm()
    }
  }
})
</script>

<style scoped>
.plan-config-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xl);
}

.form-section {
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-lg);
  padding: var(--spacing-lg);
}

.section-title {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin: 0 0 var(--spacing-lg) 0;
  font-size: var(--font-size-lg);
  color: var(--color-text-primary);
  border-bottom: 1px solid var(--color-border);
  padding-bottom: var(--spacing-md);
}

.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-md);
}

.form-group-wide {
  grid-column: 1 / -1;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.form-group label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.required-mark {
  color: var(--color-danger);
  margin-left: var(--spacing-xs);
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) 0;
}

.form-checkbox {
  width: 20px;
  height: 20px;
  cursor: pointer;
  accent-color: var(--color-primary);
}

.checkbox-label {
  margin: 0;
  cursor: pointer;
  user-select: none;
}

.field-hint {
  margin: var(--spacing-xs) 0 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.backend-fieldset {
  border: none;
  margin: 0;
  padding: 0;
  min-width: 0;
}

.backend-fieldset legend {
  padding: 0;
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.backend-checkbox-list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-md);
}

.stripe-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-md);
}

.stripe-info input[disabled] {
  background: var(--color-bg-secondary);
  color: var(--color-text-muted);
}

.btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--btn-padding-md);
  font-size: var(--font-size-base);
  font-weight: 500;
  cursor: pointer;
  border: 2px solid transparent;
  border-radius: var(--border-radius-md);
  transition: all var(--transition-fast);
}

.btn-primary {
  background-color: var(--color-primary);
  color: var(--color-white);
}

.btn-primary:hover {
  background-color: var(--color-primary-dark, var(--color-primary-hover));
}

.btn-secondary {
  background-color: var(--color-secondary, var(--color-gray-600));
  color: var(--color-white);
}

.btn-secondary:hover {
  background-color: var(--color-secondary-hover);
}

.quota-model-radio {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  margin-bottom: var(--spacing-lg);
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--color-border);
}

.quota-model-label {
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
}

.radio-group {
  display: flex;
  gap: var(--spacing-lg);
}

.radio-option {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  cursor: pointer;
}

.size-quota-composer {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.composer-subtitle {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.size-quota-rows {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.size-quota-row {
  display: grid;
  grid-template-columns: 1fr 1fr auto;
  gap: var(--spacing-md);
  align-items: end;
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-md);
}

.row-field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.row-field label {
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
}

.row-count-input {
  max-width: 100px;
}

.btn-icon {
  width: 36px;
  height: 36px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  background: transparent;
  color: var(--color-text-muted);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-md);
  cursor: pointer;
}

.btn-icon:hover {
  color: var(--color-danger);
  border-color: var(--color-danger);
}

.btn-add-row {
  align-self: flex-start;
}

.composer-hint {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-secondary);
  border-left: 3px solid var(--color-primary);
  border-radius: var(--border-radius-md);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.computed-preview {
  margin-top: var(--spacing-md);
  padding: var(--spacing-md);
  background: var(--color-bg-tertiary, var(--color-bg-secondary));
  border-radius: var(--border-radius-md);
  border: 1px dashed var(--color-border);
}

.computed-preview h4 {
  margin: 0 0 var(--spacing-sm) 0;
  font-size: var(--font-size-sm);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
}

.preview-values {
  display: flex;
  gap: var(--spacing-lg);
  flex-wrap: wrap;
}

.preview-value {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.computed-preview-hint {
  margin: var(--spacing-sm) 0 0 0;
  font-size: var(--font-size-xs);
  color: var(--color-text-muted);
  font-style: italic;
}

.validation-message {
  font-size: var(--font-size-xs);
  color: var(--color-danger);
  margin-top: var(--spacing-xs);
}

.validation-block {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-danger-bg);
  border-radius: var(--border-radius-md);
  font-size: var(--font-size-sm);
}

.count-mode-section {
  padding: var(--spacing-md);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-md);
}

.count-mode-hint {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 768px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .stripe-info {
    grid-template-columns: 1fr;
  }

  .size-quota-row {
    grid-template-columns: 1fr;
  }

  .ocf-bracket-row {
    grid-template-columns: 1fr;
  }
}

/* Seat pricing. Classes are ocf- prefixed because unprefixed names here have
   collided with global classes before. */
.ocf-seat-pricing {
  border-top: 1px solid var(--color-border);
  padding-top: 1rem;
  margin-top: 0.5rem;
}

.ocf-tiered-toggle {
  margin-top: 0.75rem;
}

.ocf-bracket-editor {
  margin-top: 0.75rem;
}

.ocf-bracket-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr auto;
  gap: 0.5rem;
  align-items: end;
  margin-bottom: 0.5rem;
}

/* The preview swaps between loading, empty, error and table states as the admin
   types. A reserved minimum height keeps the save button still while it does —
   a control that moves under the cursor is the layout-shift failure this project
   treats as a bug, not a detail. */
.ocf-bracket-preview {
  margin-top: 1rem;
  padding: 0.75rem;
  min-height: 15rem;
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-md);
  background: var(--color-background);
}

.ocf-bracket-preview h5 {
  margin: 0 0 0.5rem;
  font-size: 0.9rem;
  color: var(--color-text-primary);
}

.ocf-preview-state {
  margin: 0.5rem 0;
  color: var(--color-text-secondary);
  font-size: 0.85rem;
}

.ocf-preview-error {
  color: var(--color-danger, var(--color-text-primary));
}

.ocf-preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

.ocf-preview-table th,
.ocf-preview-table td {
  padding: 0.25rem 0.5rem;
  text-align: right;
  border-bottom: 1px solid var(--color-border);
  color: var(--color-text-primary);
}

.ocf-preview-table th:first-child,
.ocf-preview-table td:first-child {
  text-align: left;
}

.ocf-preview-note {
  margin: 0.75rem 0 0;
  padding: 0.5rem 0.75rem;
  border-left: 3px solid var(--color-warning, var(--color-primary));
  background: var(--color-surface, transparent);
  color: var(--color-text-primary);
  font-size: 0.85rem;
}
</style>
