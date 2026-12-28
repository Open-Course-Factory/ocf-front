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

<!--
  The create and edit form of the generic list, drawn from the store's
  fieldList (board 449, "Les champs du formulaire"): the label above each
  control, the help or the error under it.
-->
<template>
  <BaseModal
    :visible="visible"
    :title="title || (entity ? t('entityModal.modify') : t('entityModal.add'))"
    size="medium"
    :show-default-footer="true"
    :confirm-text="saveText || (entity ? t('entityModal.buttonModify') : t('entityModal.buttonAdd'))"
    :cancel-text="t('entityModal.buttonCancel')"
    confirm-test-id="entity-modal-save"
    cancel-test-id="entity-modal-cancel"
    @close="closeModal"
    @confirm="handleEvent(entity ? 'modify' : 'submit')"
  >
    <form class="labinux-form" novalidate @submit.prevent="handleEvent(entity ? 'modify' : 'submit')">
      <template v-for="[name, field] of formFields" :key="name">
        <template v-if="field.type == 'checkbox'">
          <label class="labinux-check">
            <input
              :id="name"
              v-model="data[name]"
              type="checkbox"
              :aria-invalid="errors[name] ? 'true' : undefined"
              :aria-describedby="field.hint ? `${name}-help` : undefined"
            />
            {{ field.label }}<span v-if="field.required" class="labinux-required">&nbsp;*</span>
          </label>
          <span v-if="field.hint" :id="`${name}-help`" class="labinux-field-help">{{ field.hint }}</span>
        </template>

        <!-- Checkbox group: several values, stored as a JSON array -->
        <fieldset v-else-if="field.type == 'checkbox-group'" :id="name" class="labinux-check-group">
          <legend>{{ field.label }}<span v-if="field.required" class="labinux-required">&nbsp;*</span></legend>
          <p v-if="!checkboxGroupLoaded[name]" class="labinux-field-help">
            <Loader2 :size="16" class="ocf-spin" aria-hidden="true" /> {{ t('entityModal.loading') }}
          </p>
          <p v-else-if="checkboxGroupOptions[name]?.length === 0" class="labinux-field-help">
            {{ t('entityModal.noOptionsAvailable') }}
          </p>
          <div v-else class="labinux-check-group-options">
            <label v-for="option in checkboxGroupOptions[name]" :key="option.value" class="labinux-check">
              <input
                :id="`${name}-${option.value}`"
                type="checkbox"
                :checked="isInCheckboxGroup(name, option.value)"
                @change="toggleCheckboxGroupItem(name, option.value)"
              />
              {{ option.text }}
            </label>
          </div>
          <span v-if="errors[name]" class="labinux-field-help is-error">{{ errors[name] }}</span>
        </fieldset>

        <div v-else class="labinux-field">
          <label :for="name" class="labinux-field-label">
            {{ field.label }}<span v-if="field.required" class="labinux-required">&nbsp;*</span>
            <!-- A field whose value is a colour (swatchOf) shows the colour chosen. -->
            <span v-if="field.swatchOf?.(data[name])" class="labinux-field-swatch" :style="{ background: field.swatchOf(data[name]) }" :data-testid="`swatch-${name}`" aria-hidden="true"></span>
          </label>

          <!-- A control the form has none for, drawn by the page in the slot named after the field. -->
          <slot
            v-if="$slots[`field-${name}`]"
            :name="`field-${name}`"
            :value="data[name]"
            :update="(value: unknown) => data[name] = value"
            :input-id="name"
          />

          <textarea
            v-else-if="field.type == 'textarea' || field.type == 'advanced-textarea'"
            :id="name"
            v-model="data[name]"
            :rows="field.type == 'advanced-textarea' ? 5 : 3"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          />

          <select
            v-else-if="field.type == 'select'"
            :id="name"
            v-model="data[name]"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          >
            <option value="">{{ t('entityModal.selectOption') }}</option>
            <option v-for="option in field.options" :key="option.value" :value="option.value">
              {{ option.text }}
            </option>
          </select>

          <input
            v-else-if="field.type == 'number'"
            :id="name"
            v-model.number="data[name]"
            type="number"
            :min="field.min"
            :max="field.max"
            :step="field.step || 1"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          />

          <input
            v-else-if="field.type == 'date'"
            :id="name"
            v-model="data[name]"
            type="date"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          />

          <!-- Date and time, on the visitor's clock -->
          <input
            v-else-if="field.type == 'datetime'"
            :id="name"
            v-model="data[name]"
            type="datetime-local"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          />

          <template v-else-if="field.type == 'searchable-select'">
            <input
              :id="name"
              v-model="searchQueries[name]"
              type="text"
              role="combobox"
              autocomplete="off"
              :aria-expanded="isListboxOpen(name) ? 'true' : 'false'"
              :aria-controls="`${name}-listbox`"
              class="labinux-input"
              :placeholder="field.placeholder || t('entityModal.searchPlaceholder')"
              v-bind="describedBy(name, field)"
              @input="onSearchInput(name, field)"
              @focus="onSearchableFocus(name)"
              @blur="onSearchableBlur(name)"
            />
            <div v-if="isListboxOpen(name)" :id="`${name}-listbox`" role="listbox" class="labinux-listbox">
              <div v-if="isSearching[name]" class="labinux-option is-note">{{ t('entityModal.searching') }}</div>
              <div
                v-for="(item, idx) in searchResults[name]"
                v-else
                :key="item[field.itemValue || 'value'] || item.value || item.id || idx"
                role="option"
                :aria-selected="data[name] === (item[field.itemValue || 'value'] || item.value || item.id)"
                class="labinux-option"
                @mousedown.prevent="selectSearchableItem(name, item, field)"
              >
                {{ item[field.itemText || 'label'] || item.label || item.text || item.display_name }}
              </div>
            </div>
          </template>

          <!-- Multi-select: the parent entity a foreign key points to -->
          <select
            v-else-if="field.type == 'multi-select'"
            :id="name"
            v-model="data[name]"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          >
            <option :value="null">{{ t('entityModal.selectOption') }}</option>
            <option v-for="option in getParentSelectOptions(name)" :key="option.value" :value="option.value">
              {{ option.text }}
            </option>
          </select>

          <input
            v-else-if="field.type == 'input' || field.type == 'email'"
            :id="name"
            v-model="data[name]"
            :type="field.type == 'email' ? 'email' : 'text'"
            class="labinux-input"
            v-bind="describedBy(name, field)"
          />

          <span
            v-if="errors[name] || field.hint"
            :id="`${name}-help`"
            class="labinux-field-help"
            :class="{ 'is-error': errors[name] }"
          >{{ errors[name] || field.hint }}</span>
        </div>
      </template>

      <!-- A child picked from its own store (sub-entities) -->
      <template v-for="[name, store] of creatableSubEntities" :key="name">
        <div class="labinux-field">
          <label :for="name" class="labinux-field-label">{{ entityStore.fieldList.get(name)?.label || name }}</label>
          <select :id="name" v-model="data[name]" class="labinux-input" v-bind="describedBy(name, {})">
            <option value="">{{ t('entityModal.selectOption') }}</option>
            <option v-for="item in store.selectDatas" :key="item.value" :value="item.value">{{ item.text }}</option>
          </select>
          <span v-if="errors[name]" :id="`${name}-help`" class="labinux-field-help is-error">{{ errors[name] }}</span>
        </div>
      </template>

      <p v-if="hasRequiredFields" class="labinux-required-legend">
        <span class="labinux-required">*</span> {{ t('entityModal.requiredLegend') }}
      </p>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
import { reactive, watch, computed } from 'vue';
import { Store } from 'pinia';
import { useTranslations } from '../../composables/useTranslations';
import { Loader2 } from 'lucide-vue-next';
import BaseModal from './BaseModal.vue';

const { t } = useTranslations({
  en: {
    entityModal: {
      modify: 'Modify',
      add: 'Add',
      selectOption: 'Select an option',
      buttonModify: 'Modify',
      buttonAdd: 'Add',
      buttonCancel: 'Cancel',
      fieldRequired: 'Fill in "{field}".',
      nameAlreadyUsed: 'This name is already used.',
      invalidNumber: 'Please enter a valid number.',
      numberTooSmall: 'Value must be at least {min}.',
      numberTooLarge: 'Value must be at most {max}.',
      searchPlaceholder: 'Search',
      searching: 'Searching…',
      noResults: 'No results found',
      loading: 'Loading…',
      noOptionsAvailable: 'No options available',
      requiredLegend: 'Required field'
    }
  },
  fr: {
    entityModal: {
      modify: 'Modifier',
      add: 'Ajouter',
      selectOption: 'Sélectionner une option',
      buttonModify: 'Modifier',
      buttonAdd: 'Ajouter',
      buttonCancel: 'Annuler',
      fieldRequired: 'Renseignez le champ "{field}".',
      nameAlreadyUsed: 'Ce nom est déjà utilisé.',
      invalidNumber: 'Veuillez entrer un nombre valide.',
      numberTooSmall: 'La valeur doit être au moins {min}.',
      numberTooLarge: 'La valeur doit être au plus {max}.',
      searchPlaceholder: 'Rechercher',
      searching: 'Recherche en cours…',
      noResults: 'Aucun résultat trouvé',
      loading: 'Chargement…',
      noOptionsAvailable: 'Aucune option disponible',
      requiredLegend: 'Champ obligatoire'
    }
  }
});

const data = reactive({});
const errors = reactive({});

// State for searchable-select fields
const searchQueries = reactive<Record<string, string>>({});
const searchResults = reactive<Record<string, any[]>>({});
const searchableOptions = reactive<Record<string, any[]>>({});
const isSearching = reactive<Record<string, boolean>>({});
const showDropdown = reactive<Record<string, boolean>>({});
const selectedItemText = reactive<Record<string, string>>({});

// State for checkbox-group fields
const checkboxGroupOptions = reactive<Record<string, any[]>>({});
const checkboxGroupLoaded = reactive<Record<string, boolean>>({});

const props = defineProps<{
  visible: boolean;
  entity?: any;
  entityStore: Store;
  entityName: string;
  /** The modal's title, worded for the entity ("Modifier le plan Solo"). */
  title?: string;
  /** The main button's label ("Ajouter le plan"). */
  saveText?: string;
  /** Values the page already knows (the organisation a class goes in): their fields are not shown, and they go out with the form. */
  fixedValues?: Record<string, unknown>;
  /** What a creation form opens on instead of the fields' defaults (a copy of another entity). */
  initialValues?: Record<string, unknown>;
}>();
const emit = defineEmits<{
  (e: 'submit', data: Record<string, string>): void;
  (e: 'modify', data: Record<string, string>): void;
  (e: 'close'): void;
}>();

/** The fields this form shows: creatable ones when adding, editable ones when editing. */
const formFields = computed(() => [...props.entityStore.fieldList].filter(([name, field]: [string, any]) =>
  field.type != 'subentity' && !(name in (props.fixedValues ?? {})) &&
  ((!props.entity && field.toBeSet) || (props.entity && field.toBeEdited))));

const creatableSubEntities = computed(() => [...(props.entityStore.subEntitiesStores ?? [])]
  .filter(([name]: [string, any]) => props.entityStore.fieldList.get(name)?.toBeSet));

// The help or the error under a control is its description, and an error marks it invalid.
function describedBy(name: string, field: any): { 'aria-invalid'?: 'true'; 'aria-describedby'?: string } {
  return {
    'aria-invalid': errors[name] ? 'true' : undefined,
    'aria-describedby': errors[name] || field.hint ? `${name}-help` : undefined
  };
}

function isListboxOpen(name: string): boolean {
  return !!showDropdown[name] && (searchResults[name]?.length > 0 || !!isSearching[name]);
}

const hasRequiredFields = computed(() => {
  for (const [, field] of props.entityStore.fieldList) {
    if (field.required && field.type !== 'subentity' &&
        ((!props.entity && field.toBeSet) || (props.entity && field.toBeEdited))) {
      return true
    }
  }
  return false
})

prepareNeededField();

function getParentSelectOptions(fieldName: string): Array<{ value: string; text: string }> {
  const parentStores = (props.entityStore as any).parentEntitiesStores;
  if (!parentStores) return [];
  const store = parentStores.get(fieldName);
  if (!store) return [];
  return store.selectDatas || store.getSelectDatas?.(store.entities) || [];
}

function isFieldRequired(field: any): boolean {
  return field.required === true;
}

function validateFields() {
  let res = true;

  props.entityStore.fieldList.forEach((value, key) => {
    if (key in (props.fixedValues ?? {})) return
    if ((!props.entity && value.toBeSet) || (props.entity && value.toBeEdited)) {
      // Check if field is required and empty
      const isEmpty = value.type === 'checkbox'
        ? false // Checkboxes are never empty (they're boolean)
        : value.type === 'checkbox-group'
        ? (!Array.isArray(data[key]) || data[key].length === 0)
        : value.type === 'number'
        ? (data[key] === undefined || data[key] === null || data[key] === '')
        : (data[key]?.toString().trim() === '' || data[key] === undefined);

      if (isFieldRequired(value) && isEmpty) {
        errors[key] = t('entityModal.fieldRequired', { field: value.label || key });
        res = false;
      } else if (
        key === 'name' && // Only check uniqueness for 'name' field
        props.entityStore.entities.some(
          (storeEntity) => storeEntity.name === data[key]?.toString().trim() &&
          (!props.entity || storeEntity.id !== props.entity.id)
        )
      ) {
        errors[key] = t('entityModal.nameAlreadyUsed');
        res = false;
      } else if (value.type === 'number' && data[key] !== undefined && data[key] !== null && data[key] !== '') {
        // Validate number constraints
        const num = Number(data[key]);
        if (isNaN(num)) {
          errors[key] = t('entityModal.invalidNumber');
          res = false;
        } else if (value.min !== undefined && num < value.min) {
          errors[key] = t('entityModal.numberTooSmall', { min: value.min });
          res = false;
        } else if (value.max !== undefined && num > value.max) {
          errors[key] = t('entityModal.numberTooLarge', { max: value.max });
          res = false;
        } else {
          errors[key] = null;
        }
      } else {
        errors[key] = null;
      }
    }
  });

  return res;
}

function formatFields() {
  Object.keys(data).forEach((key) => {
    const fieldType = props.entityStore.fieldList.get(key)?.type;
    if (fieldType === 'advanced-textarea') {
      data[key] = data[key].split('\n');
    } else if (fieldType === 'checkbox-group') {
      data[key] = JSON.stringify(data[key] || []);
    } else if ((fieldType === 'date' || fieldType === 'datetime') && !data[key]) {
      // An untouched date input holds "" — no backend parses that as a time,
      // so an absent optional date must leave the payload entirely.
      delete data[key];
    } else if (fieldType === 'datetime') {
      data[key] = new Date(data[key]).toISOString();
    } else if (fieldType === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(data[key])) {
      // ocf-core decodes times as RFC3339 and answers 500 to a bare day (#464).
      // A picked day means "through that day", on the visitor's clock.
      data[key] = new Date(`${data[key]}T23:59:59`).toISOString();
    }
  });
}

function handleEvent(event) {
  if (validateFields()) {
    formatFields();
    if (props.entity) {
      data['id'] = props.entity['id'];
    } else {
      delete data['id'];
    }
    emit(event, { ...data, ...props.fixedValues });
    // No reset here: the request this emit starts may fail, and a teacher
    // facing an error must find their input intact, not a blanked form.
    // The visible-watcher resets fresh state on every open instead.
  }
}

function resetForm() {
  Object.keys(data).forEach((key) => {
    delete data[key];
  });
  Object.keys(errors).forEach((key) => {
    delete errors[key];
  });
}

function closeModal() {
  emit('close');
}

watch(() => props.visible, (newVal) => {
  if (newVal) {
    // Reset FIRST: the old order wiped the defaults prepareNeededField had
    // just seeded, which is why creation forms always opened blank.
    resetForm();
    prepareNeededField();
    if (props.entity) {
      populateDataFromEntity();
    } else if (props.initialValues) {
      Object.assign(data, props.initialValues);
    }
  }
});

// A datetime-local input takes "YYYY-MM-DDTHH:mm" on the visitor's own clock.
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function populateDataFromEntity() {
  props.entityStore.fieldList.forEach((value, key) => {
    if (value.toBeEdited) {
      if (value.type === 'advanced-textarea') {
        data[key] = props.entity[key]?.join('\n') || '';
      } else if (value.type === 'checkbox') {
        data[key] = props.entity[key] === true || props.entity[key] === 'true';
      } else if (value.type === 'number') {
        data[key] = props.entity[key] !== undefined ? Number(props.entity[key]) : '';
      } else if (value.type === 'searchable-select') {
        const entityValue = props.entity[key];
        data[key] = entityValue || null;
        // Set display text from loaded options
        if (entityValue && searchableOptions[key]) {
          selectedItemText[key] = getItemDisplayText(key, value, entityValue);
          searchQueries[key] = selectedItemText[key];
        }
      } else if (value.type === 'datetime') {
        data[key] = props.entity[key] ? toLocalInput(props.entity[key]) : '';
      } else if (value.type === 'date') {
        // A date input takes "YYYY-MM-DD"; sv-SE writes the day in that shape.
        data[key] = props.entity[key] ? new Date(props.entity[key]).toLocaleDateString('sv-SE') : '';
      } else if (value.type === 'checkbox-group') {
        const raw = props.entity[key];
        if (Array.isArray(raw)) {
          data[key] = [...raw];
        } else if (typeof raw === 'string' && raw) {
          try { data[key] = JSON.parse(raw); } catch { data[key] = []; }
        } else {
          data[key] = [];
        }
      } else {
        data[key] = props.entity[key] || '';
      }
    }
  });
}

function prepareNeededField() {
  props.entityStore.fieldList.forEach((value, key) => {
    if (key in (props.fixedValues ?? {})) return
    if ((!props.entity && value.toBeSet) || (props.entity && value.toBeEdited)) {
      // A creation form opens on the field's declared default when it has one
      // (edit mode overwrites this from the entity right after).
      if (!props.entity && value.defaultValue !== undefined) {
        data[key] = value.defaultValue;
      } else if (value.type === 'checkbox') {
        data[key] = false;
      } else if (value.type === 'number') {
        data[key] = value.min !== undefined ? value.min : '';
      } else if (value.type === 'searchable-select') {
        data[key] = null;
        searchQueries[key] = '';
        searchResults[key] = [];
        searchableOptions[key] = [];
        isSearching[key] = false;
        showDropdown[key] = false;
        selectedItemText[key] = '';
        // Load options if optionsLoader is provided
        if (value.optionsLoader) {
          loadSearchableOptions(key, value);
        }
      } else if (value.type === 'checkbox-group') {
        data[key] = [];
        checkboxGroupOptions[key] = [];
        checkboxGroupLoaded[key] = false;
        if (value.optionsLoader) {
          value.optionsLoader().then((opts: any[]) => {
            checkboxGroupOptions[key] = opts;
          }).catch(() => {
            checkboxGroupOptions[key] = [];
          }).finally(() => {
            checkboxGroupLoaded[key] = true;
          });
        } else {
          checkboxGroupLoaded[key] = true;
        }
      } else {
        data[key] = '';
      }
      errors[key] = null;
    }
  });

  if (props.entityStore.subEntitiesStores.size > 0) {
    props.entityStore.subEntitiesStores.forEach((_store, subKey) => {
      data[subKey] = '';
      errors[subKey] = null;
    });
  }
}

// Load options for searchable-select field
async function loadSearchableOptions(fieldName: string, fieldConfig: any) {
  if (!fieldConfig.optionsLoader) return;

  try {
    isSearching[fieldName] = true;
    const options = await fieldConfig.optionsLoader();
    searchableOptions[fieldName] = options;
    searchResults[fieldName] = options; // Initially show all options

    // If there's already a selected value (editing mode), update display text
    if (data[fieldName]) {
      const displayText = getItemDisplayText(fieldName, fieldConfig, data[fieldName]);
      if (displayText) {
        selectedItemText[fieldName] = displayText;
        searchQueries[fieldName] = displayText;
      }
    }
  } catch (error) {
    console.error(`Failed to load options for ${fieldName}:`, error);
    searchableOptions[fieldName] = [];
    searchResults[fieldName] = [];
  } finally {
    isSearching[fieldName] = false;
  }
}

// Handle search input for searchable-select field
async function onSearchInput(fieldName: string, fieldConfig: any) {
  const query = searchQueries[fieldName]?.trim() || '';

  // If using searchFunction, call it
  if (fieldConfig.searchFunction) {
    if (query.length < 2) {
      searchResults[fieldName] = [];
      return;
    }

    isSearching[fieldName] = true;
    try {
      const results = await fieldConfig.searchFunction(query);
      searchResults[fieldName] = results;
    } catch (error) {
      console.error(`Search error for ${fieldName}:`, error);
      searchResults[fieldName] = [];
    } finally {
      isSearching[fieldName] = false;
    }
  } else {
    // Filter local options
    const options = searchableOptions[fieldName] || [];
    if (query.length === 0) {
      searchResults[fieldName] = options;
    } else {
      const itemText = fieldConfig.itemText || 'label';
      searchResults[fieldName] = options.filter((option: any) => {
        const text = option[itemText] || option.label || option.text || '';
        return text.toLowerCase().includes(query.toLowerCase());
      });
    }
  }
}

// Select an item from searchable-select dropdown
function selectSearchableItem(fieldName: string, item: any, fieldConfig: any) {
  const itemValue = fieldConfig.itemValue || 'value';
  const itemText = fieldConfig.itemText || 'label';

  data[fieldName] = item[itemValue] || item.value || item.id;
  selectedItemText[fieldName] = item[itemText] || item.label || item.text || item.display_name || '';
  searchQueries[fieldName] = selectedItemText[fieldName];
  showDropdown[fieldName] = false;
}

// Handle focus on searchable-select field
function onSearchableFocus(fieldName: string) {
  showDropdown[fieldName] = true;
  // Show all options if no search query
  const fieldConfig = props.entityStore.fieldList.get(fieldName);
  if (!searchQueries[fieldName] && fieldConfig) {
    searchResults[fieldName] = searchableOptions[fieldName] || [];
  }
}

// Handle blur on searchable-select field
function onSearchableBlur(fieldName: string) {
  // Delay hiding dropdown to allow click events to fire
  setTimeout(() => {
    showDropdown[fieldName] = false;
  }, 200);
}

// Check if a value is selected in a checkbox-group
function isInCheckboxGroup(fieldName: string, value: string): boolean {
  return Array.isArray(data[fieldName]) && data[fieldName].includes(value);
}

// Toggle a value in a checkbox-group
function toggleCheckboxGroupItem(fieldName: string, value: string) {
  if (!Array.isArray(data[fieldName])) data[fieldName] = [];
  const idx = data[fieldName].indexOf(value);
  if (idx >= 0) {
    data[fieldName].splice(idx, 1);
  } else {
    data[fieldName].push(value);
  }
}

// Get display text for a selected value
function getItemDisplayText(fieldName: string, fieldConfig: any, value: any): string {
  if (!value) return '';

  const options = searchableOptions[fieldName] || [];
  const itemValue = fieldConfig.itemValue || 'value';
  const itemText = fieldConfig.itemText || 'label';

  const item = options.find((opt: any) => (opt[itemValue] || opt.value || opt.id) === value);
  return item ? (item[itemText] || item.label || item.text || item.display_name || '') : '';
}
</script>
