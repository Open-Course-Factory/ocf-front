# OCF Design System

**Version:** 1.1.1
**Last Updated:** 2026-06-04

Complete guide to the Open Course Factory (OCF) design system - a comprehensive set of reusable styles, components, and patterns for consistent, theme-ready UI.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [File Structure](#file-structure)
3. [Design Tokens](#design-tokens)
4. [Components](#components)
5. [Utility Classes](#utility-classes)
6. [Migration Guide](#migration-guide)
7. [Migrated Components](#migrated-components)
8. [Theming & Dark Mode](#theming--dark-mode)
9. [Best Practices](#best-practices)

---

## 🎯 Overview

The OCF Design System provides:

- **100+ design tokens** for colors, spacing, typography, etc.
- **50+ reusable component classes** (.btn, .card, .form-control, etc.)
- **30+ utility classes** for rapid development
- **Dark mode ready** with pre-defined color variants
- **50-70% CSS reduction** per migrated component
- **Theme creation** reduced from weeks to ~1 hour

### Benefits

✅ **Consistency** - Unified look across the entire application
✅ **Maintainability** - Change once, applies everywhere
✅ **Theming** - Easy dark mode or custom themes
✅ **Performance** - Reduced CSS duplication
✅ **Developer Experience** - Faster development with reusable classes
✅ **Accessibility** - Built-in focus states and semantic HTML

---

## 📁 File Structure

```
src/assets/styles/
├── variables.css      # Design tokens (colors, spacing, typography, etc.)
├── components.css     # Reusable component styles
└── main.css          # Global styles and imports
```

**Import in `src/main.ts`:**

```typescript
import './assets/styles/main.css'
```

---

## 🎨 Design Tokens

**Source of truth: the Labinux design boards (November 2026).** Every value in
`variables.css` comes from the boards' `--lx-*` variables, light and dark:

| Board variable | Token | Light | Dark |
|---|---|---|---|
| `--lx-page` | `--color-bg-secondary` | #f8fafc | #1a1a1a |
| `--lx-sunken` | `--color-bg-sunken` | #f8fafc | #262626 |
| `--lx-surface` | `--color-bg-primary` | #ffffff | #2d2d2d |
| `--lx-subtle` | `--color-bg-tertiary` | #f1f5f9 | #3a3a3a |
| `--lx-border` / `--lx-border-strong` | `--color-border-light` / `-medium` | #e2e8f0 / #cbd5e1 | #404040 / #555555 |
| `--lx-strong` / `--lx-text` / `--lx-muted` | `--color-text-primary` / `-secondary` / `-muted` | #0f172a / #334155 / #475569 | #f5f5f5 / #d0d0d0 / #b0b0b0 |
| button blue | `--color-primary` | #2563eb | #2563eb |
| `--lx-link` | `--color-link` (text and links in blue) | #2563eb | #7aa7ff |
| `--lx-primary-soft` | `--color-primary-bg` (mixed from the primary) | ≈ #eff6ff | ≈ #1f2a40 |
| `--lx-success-soft` / `-border` / `-text` | `--color-success-bg` / `-border` / `-text` | #ecfdf5 / #a7f3d0 / #15803d | #183326 / #2f6b4f / #6ee7a8 |
| `--lx-warn-soft` / `-border` / `-text` | `--color-warning-bg` / `-border` / `-text` | #fffbeb / #fde68a / #92400e | #3a3120 / #6b5a1e / #fcd34d |
| `--lx-danger-border` / `-text` | `--color-danger-border` / `-text` | #fecaca / #b91c1c | #7f1d1d / #fca5a5 |
| `--lx-step-soft` / `-text` | `--scenario-node-terminal-bg` / `--scenario-node-terminal` | #fbe9e7 / #e65100 | #3d2418 / #ffab7a |
| `--lx-info-text` | `--color-info-text` | #0e7490 | #67e8f9 |
| `--lx-code` | `--color-code` | #c2185b | #ff8fb8 |

Greys are Tailwind's slate (`--color-gray-50` … `-900`). Fonts are Inter (text)
and JetBrains Mono (code and terminal), **self-hosted** through `@fontsource`
packages imported in `main.ts`: no font CDN, for RGPD. The type scale follows
the boards: 12, 13, 14 (`--font-size-control`), 15 (base), 16, 17 (`lg`), 20,
26, 30, 40 and the display sizes 52, 56, 64. Radii: 4, 6, 8, 12 and the 50 px
pill (`--border-radius-pill`). Element Plus's `--el-*` variables are set from
these tokens in `main.css`.

The sections below predate the boards; where a value differs, `variables.css`
wins.

### Colors

#### Primary Colors

```css
--color-primary: #007bff           /* Main brand color */
--color-primary-hover: #0056b3     /* Hover state */
--color-primary-light: rgba(0, 123, 255, 0.1)
--color-primary-shadow: rgba(0, 123, 255, 0.2)
```

#### Status Colors

```css
--color-success: #28a745    /* Green for success */
--color-danger: #dc3545     /* Red for errors/delete */
--color-warning: #ffc107    /* Yellow for warnings */
--color-info: #17a2b8       /* Blue for info */
```

#### Neutral Colors

```css
--color-white: #ffffff
--color-black: #000000
--color-gray-50 through --color-gray-900  /* Full gray scale */

/* Text Colors */
--color-text-primary: #333333
--color-text-secondary: #555555
--color-text-muted: #6c757d

/* Background Colors */
--color-bg-primary: #ffffff
--color-bg-secondary: #f8f9fa
--color-bg-tertiary: #e9ecef

/* Border Colors */
--color-border-light: #e0e0e0
--color-border-medium: #ddd
--color-border-dark: #adb5bd
```

#### Dark Mode Colors

```css
[data-theme="dark"] {
  --color-bg-primary: #1a1a1a
  --color-bg-secondary: #2d2d2d
  --color-bg-tertiary: #3a3a3a
  --color-text-primary: #e0e0e0
  --color-text-secondary: #b0b0b0
  --color-text-muted: #888888
  --color-border-light: #404040
  --color-border-medium: #555555
  /* ... */
}
```

### Spacing

```css
--spacing-xs: 4px      /* Extra small */
--spacing-sm: 8px      /* Small */
--spacing-md: 16px     /* Medium (base) */
--spacing-lg: 24px     /* Large */
--spacing-xl: 32px     /* Extra large */
--spacing-2xl: 48px    /* 2x Extra large */
```

**Usage:**

```css
.my-component {
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
  gap: var(--spacing-sm);
}
```

### Typography

#### Font Sizes

```css
--font-size-xs: 0.75rem    /* 12px */
--font-size-sm: 0.85rem    /* 13.6px */
--font-size-base: 0.95rem  /* 15.2px */
--font-size-md: 1rem       /* 16px */
--font-size-lg: 1.125rem   /* 18px */
--font-size-xl: 1.25rem    /* 20px */
--font-size-2xl: 1.5rem    /* 24px */
--font-size-3xl: 1.875rem  /* 30px */
--font-size-4xl: 2.25rem   /* 36px */
```

#### Font Weights

```css
--font-weight-normal: 400
--font-weight-medium: 500
--font-weight-semibold: 600
--font-weight-bold: 700
```

#### Line Heights

```css
--line-height-tight: 1.25
--line-height-normal: 1.5
--line-height-relaxed: 1.75
```

#### Font Families

```css
--font-family-primary: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif
--font-family-monospace: "Courier New", Courier, monospace
```

### Borders & Shadows

#### Border Radius

```css
--border-radius-sm: 4px
--border-radius-md: 6px
--border-radius-lg: 8px
--border-radius-xl: 12px
--border-radius-full: 9999px  /* For circles */
```

#### Border Width

```css
--border-width-thin: 1px
--border-width-medium: 2px
--border-width-thick: 4px
```

#### Shadows

```css
--shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.05)
--shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.1)
--shadow-md: 0 4px 8px rgba(0, 0, 0, 0.1)
--shadow-lg: 0 8px 16px rgba(0, 0, 0, 0.15)
--shadow-xl: 0 12px 24px rgba(0, 0, 0, 0.2)

/* Focus Shadows */
--shadow-focus-primary: 0 0 0 3px rgba(0, 123, 255, 0.25)
--shadow-focus-danger: 0 0 0 3px rgba(220, 53, 69, 0.25)
```

#### Page, card and band (both themes)

The page is the darkest layer and cards sit lighter on it, in dark mode as in
light mode:

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg-secondary` | #f8f9fa | #1a1a1a | the page |
| `--color-bg-sunken` | = `--color-bg-secondary` | #262626 | a band inside a card: a panel's header or footer, a status line |
| `--color-bg-primary` | #ffffff | #2d2d2d | cards, modals, bars |
| `--color-bg-tertiary` | #f1f3f5 | #3a3a3a | a subtle fill on a card: segmented controls, chips |

Dark mode had page and card the other way round until November 2026.

#### Brand showcase

For the blocks that must stand out from the app's neutral surfaces: the public
challenge pages (`/defis`, `/defi/N`) and anything built in their image.

```css
--gradient-brand: linear-gradient(184.78deg, #fa709a 7.64%, #fee140 120.07%)
--color-on-brand: #0f172a          /* text on --gradient-brand, both themes */
--color-billboard-bg: #0f172a      /* both themes */
--color-billboard-text: #ffffff
--color-billboard-muted: #cbd5e1
--color-billboard-accent: #fee140
--shadow-billboard: 0 30px 80px rgba(15, 23, 42, 0.25)   /* dark: rgba(0, 0, 0, 0.5) */
```

Use them through `Billboard.vue`, `BrandPill.vue` and `ChallengeBillboard.vue`
rather than directly, except for a one-off decoration on a showcase page.
Posters take their colours from `posterPalette(number)` in
`publicChallengeService.ts`, the boards' fixed palette.

### Transitions

```css
--transition-fast: 0.15s ease
--transition-base: 0.2s ease
--transition-slow: 0.3s ease
```

### Z-Index

```css
--z-index-dropdown: 100
--z-index-sticky: 200
--z-index-modal: 1000
--z-index-tooltip: 1100
```

---

## 🧩 Components

### Buttons

```html
<!-- Primary button -->
<button class="btn btn-primary">Save Changes</button>

<!-- Secondary button -->
<button class="btn btn-secondary">Cancel</button>

<!-- Danger button -->
<button class="btn btn-danger">Delete</button>

<!-- Success button -->
<button class="btn btn-success">Confirm</button>

<!-- Sizes -->
<button class="btn btn-primary btn-sm">Small</button>
<button class="btn btn-primary">Medium (default)</button>
<button class="btn btn-primary btn-lg">Large</button>

<!-- Outline variant -->
<button class="btn btn-outline-primary">Outline</button>

<!-- Icon-only button (square, transparent — for toolbars / overflow triggers) -->
<button class="btn-icon" aria-label="More actions"><EllipsisVertical :size="16" aria-hidden="true" /></button>

<!-- Disabled state -->
<button class="btn btn-primary" disabled>Disabled</button>
```

### Showcase and lab components (`src/components/UI/`, `src/components/Terminal/`)

| Component | What it is | Notes |
|---|---|---|
| `Billboard.vue` | A dark block carrying a headline, with the brand gradient as a disc in its corner. | Prop `tag` (default `div`; `router-link` makes the whole block a link). The consumer sets the padding. Slot content takes `.ocf-billboard-title`, `.ocf-billboard-accent` (the yellow words) and `.ocf-billboard-text`. |
| `BrandPill.vue` | The uppercase kicker on `--gradient-brand` ("DÉFI #6"). | |
| `Challenges/ChallengeBillboard.vue` | A challenge at full size (the home and intro boards): kicker and week, title and time, hook, the page's slots (`meta`, `status`, `actions`, `below`), the availability chip, a terminal window on the right. | `tag="router-link"` makes the whole block its link (home). |
| `SegmentedControl.vue` | Mutually exclusive choices side by side as pills. | `v-model`, `options: { value, label, icon?, text? }[]`, `label` for the group. Only the pressed option changes colour, so nothing moves. |
| `Lab/LabCard.vue` | The card of a lab page: a header line (icon, title, then the card's own status and controls in the `header` slot), a 12 px padded body, an optional `footer` slot inside the card. | The terminal card (`TerminalViewer` with `use-settings-card`) and the desktop card are this card, in a class lab and in a challenge. |
| `Terminal/ScenarioVerifyButton.vue` / `ScenarioVerifyOutcome.vue` | The step's Verify button (in the panel's actions), and what the check found (under the step's text: "Pas encore." and the script's output). | |
| `Menus/AccountMenu.vue` | The one account menu, in the app bar (TopMenu, `with-name`: initials, name, chevron) and a lab page's top bar (initials alone): the user, the organisations to switch to (the user's own personal space reads "Mon espace personnel"), profile, billing pages, the admin view (with `AdminBadge`), sign-out, the versions. | The organisations are `OrgSwitcher`'s. TopMenu no longer has its own list or admin toggle; while the user view is on, it shows the "Vue utilisateur" marker (`leave-user-view`), first of its right-hand tools, which a click leaves. The user view filters data only: the administration entry stays in the menu, outside the folded "Plus" list. Signing out returns to the admin view. |
| `Menus/OrgSwitcher.vue` | The account menu's organisation switcher, ported from the old user menu: the current organisation as a card (a 40 px tile by kind, Building2 for a team, User for a personal space; the name; the kind), a 28 px ArrowLeftRight button when there is more than one, and the "Changer d'organisation" list it opens beside the menu (32 px kind tiles, name and kind, the current one ticked). Choosing switches and closes the list and the menu, as the old menu did. | Test ids: `account-org-current`, `account-org-switch`, `account-org-flyout`, `account-org`. |
| `Terminal/CommandHistory.vue` / `ValidatedFlags.vue` | Under the console, the board's two cards side by side, 3:1 (`flex: 3 1 360px` / `1 1 200px`, 12 px gap): 8 px radius, 12px 16px padding, a 13/700 title that folds the card, a plain muted line when empty. | |
| `Terminal/ScenarioQuizPanel.vue` | The quiz as one card: a sunken header (34 px tile, the step title, "Question 1 sur 3"), the question as a fieldset with a 20 px legend, 48 px answer rows (8 px radius, real radio or checkbox, soft primary fill when chosen), the buttons in a footer band (primary 48 px, up to 280 px). | On a lab page the panel draws it into the main area (`quiz-target`, a Teleport) and keeps a line pointing there; the console docks under it as a 48 px bar (name, connected dot, chevron) that opens it below. |
| `Challenges/ChallengeSubscribeForm.vue` | The weekly e-mail sign-up: `card` on the result ("Garder votre résultat", sends the finished run's guest token as `run_token`), `strip` on /defis ("Me prévenir"). | A reserved two-line status slot holds ocf-core's answer (202 pending, 400, 429, 503); the fine print links the privacy policy. |
| `Pages/PublicChallengeEmail.vue` | The e-mail links' pages: /defis/confirmer, /defis/desinscription (asks before leaving the list), /defis/mes-temps. | A bad or used link reads the same on all three. |
| `Challenges/DefiBootOverlay.vue` | Over a challenge's console while its machine boots: the phases from ocf-core's provisioning phase, the note that the clock starts with the terminal. | Absolute, so nothing moves when it lifts. |
| `ThemeToggle.vue` | Light, dark and automatic as a `SegmentedControl`. | Applies the choice with `useTheme`, and saves it to a signed-in user's settings (which `Layout` applies on every load). In the challenge header and the lab's top bar. |
| `LanguageSelector.vue` `variant="segmented"` | FR / EN as a `SegmentedControl`. | The default `select` stays for the app's settings. |
| `Auth/AuthLayout.vue` | The one frame of the sign-in and account pages (board 452): the public help's bar without its sign-in links, a 440 px card (`wide`: 640 px), "Retour au site" under it. | `title`, `lead` (the line under the title, a reserved 89 px box (three lines) that `error` takes over), or `icon` + `tone` for a status page. Page content uses `auth-common.css` (`.labinux-auth-action`, `.labinux-auth-text`, `.labinux-auth-note`, `.labinux-auth-back`), the shared `.labinux-notice` (cards-common.css: `is-info`, `is-success`, `is-warning`, `is-danger`) and `.labinux-settings-grid` for two fields side by side. |
| `Auth/AuthField.vue` | A field of those pages on the shared `.labinux-field` classes: one line under it says what it expects, and an error takes its place. | `reveal` adds the eye button; slot `aside` sits beside the label. |
| `Auth/NewPasswordFields.vue` | The one password field: the password, the checklist of `PASSWORD_RULES` (`utils/passwordConfirmation.ts`), the confirmation. | Sign-up (`columns`), new password, forced change. |
| `ScenarioElapsedTimer.vue` `variant="pill"` | The page header's clock. | The default `inline` stays in the scenario panel's footer. |

**Lab pages** (route meta `labPage: true`, the run's page) follow ScenarioClass:
no TopMenu; the collapsed nav becomes the 64 px rail (44 px items, the current
one on `--color-primary-bg`, the brand on top), styled from `Layout.vue`; the
lab's own top bar carries back, the class chip (`group_name`, with
`parent_group_name`), the deadline (`due_at`), the theme and FR/EN toggles,
briefing, abandon and `AccountMenu`. The feedback button is hidden there.
The rail's popup list (a category opened while folded) is a surface card:
12 px radius, `--shadow-xs`, 40 px text rows.

**Icons** on redesigned surfaces are `lucide-vue-next` components, 16 px in
buttons and chips, 18–20 px in tiles. Every shared component's icon prop takes
a lucide component, never a class: `LabCard`, `SegmentedControl`, `Button`,
`EmptyState`, `SettingsCard`, `TabStrip`'s tabs, `MachineTile`, and `BaseModal`'s
`title-icon`, `confirm-icon` and `cancel-icon`. A turning icon is `Loader2` with the
global `ocf-spin` class. FontAwesome stays for brand marks only, since lucide has
none: the distribution logos (`utils/distributionBrand.ts`, drawn through
`MachineTile`'s `brand` prop), GitLab and Stripe. `tests/styles/lucideIcons.test.ts`
fails on any other FontAwesome class anywhere in `src`.

**The lab player** is one set of components for a class lab and a public
challenge. `ScenarioPanel.vue` takes `audience: 'class' | 'public'` (default
`'class'`, type in `Terminal/scenarioAudience.ts`) and passes it to
`ScenarioHintPanel`, `ScenarioQuizPanel` and `ProvisioningPhaseList`. It changes
the wording only, never the rules: `'public'` drops every line that assumes a
trainer or an account (the hint-tracking notice, the link to "my scenarios",
"signalez-la à votre formateur") and says "lab" and "étape" instead of
"scénario". With `'public'` the panel's footer clock is left out, because the
page header has the one clock. The `banner` slot puts a page's own block above
the step (a challenge's `Billboard`).

The panel follows the boards' structure: the page's banner, then the step
(header and body) or the state that replaces it (validated, preparing, held at
the gate, broken, done: a 64 px mark, a 22 px title), the step's actions
(Verify and Reset, 48 px, always in place and greyed out while there is nothing
to check), and the progress band. The look they share: the step header on the
sunken band with the step type in a 34 px tile; the step text at `--font-size-base`; progressive hints in one warning box
(the count, the hints shown, the button for the next one, and, in class, who
sees the count), a legacy single hint as a warning pill; Verify (48 px, the largest button of the panel) beside an outlined
"Reset step"; the footer band with the step count, the dots and, in class, the
elapsed time. The terminal card is `TerminalViewer.vue` in settings-card mode
(`.ocf-terminal-card`), the same in `TerminalSessionPanel` and `DefiPlayer`.

### Forms

```html
<!-- Text Input -->
<div class="form-group">
  <label>Email Address</label>
  <input type="email" class="form-control" placeholder="Enter email">
  <small class="form-text">We'll never share your email.</small>
</div>

<!-- Select -->
<div class="form-group">
  <label>Choose Option</label>
  <select class="form-control form-select">
    <option>Option 1</option>
    <option>Option 2</option>
  </select>
</div>

<!-- Checkbox -->
<div class="form-group">
  <label class="checkbox-label">
    <input type="checkbox">
    <span>I agree to the terms</span>
  </label>
</div>

<!-- Invalid state -->
<input type="text" class="form-control is-invalid">
<div class="invalid-feedback">Please enter a valid value.</div>
```

### Cards

```html
<div class="card">
  <div class="card-header">
    <h2>Card Title</h2>
  </div>
  <div class="card-body">
    Card content goes here
  </div>
  <div class="card-footer">
    <button class="btn btn-primary">Action</button>
  </div>
</div>
```

### Notifications & Modals

**IMPORTANT:** all user feedback goes through the `useNotification` composable (`src/composables/useNotification.ts`). **DO NOT use HTML alert/error panels, `window.alert` or `window.confirm`.**

- `showSuccess` / `showError` / `showWarning` / `showInfo` render a **house toast** (`useToast` + `UI/ToastContainer.vue`, mounted once in `App.vue`, top-right, on every route).
- `showConfirm` opens the **Element Plus message box**, the only Element Plus dialog left in the app.

```vue
<script setup lang="ts">
import { useNotification } from '../../composables/useNotification'

const { showSuccess, showError, showWarning, showInfo, showConfirm } = useNotification()
</script>
```

#### Toasts

```typescript
showSuccess('Course saved')                    // 3 s
showError('Could not save', 'Validation')      // 4 s
showWarning('Quota almost reached')            // 3.5 s
showInfo('Did you know...')                    // 3 s
showError(workerError, 'Generation failed', { persistent: true })  // stays until closed
```

- The title is optional; it defaults to a translated "Success" / "Error" / "Warning" / "Info".
- `{ persistent: true }` keeps the toast until the user closes it: use it when the user has to act on the message (failed generation, subgroups to recreate by hand).
- The functions work outside a component setup (stores) too.

#### Confirm dialog (replaces `window.confirm`)

```typescript
const confirmed = await showConfirm(
  t('myDomain.deleteConfirm'),
  t('myDomain.deleteTitle'),          // optional, defaults to "Confirm"
  { confirmButtonText: t('myDomain.delete'), type: 'warning' }  // optional
)
if (confirmed) deleteItem()
```

`showConfirm` resolves `true` on confirm and `false` on cancel or close; the calling handler must be `async`.

#### Usage Examples

**Error Handling in Forms:**

```vue
<script setup>
import { useNotification } from '@/composables/useNotification'

const { showError, showSuccess } = useNotification()

async function saveForm() {
  if (!formData.email) {
    showError('Email is required', 'Validation Error')
    return
  }

  try {
    await api.save(formData)
    showSuccess('Form saved successfully!', 'Success')
  } catch (error) {
    showError(error.message || 'Failed to save form', 'Error')
  }
}
</script>
```

**Confirming Destructive Actions:**

```vue
<script setup>
import { useNotification } from '@/composables/useNotification'

const { showConfirm, showSuccess } = useNotification()

async function deleteItem(itemId) {
  const confirmed = await showConfirm(
    'This action cannot be undone. Are you sure?',
    'Delete Item',
    {
      confirmButtonText: 'Yes, Delete',
      cancelButtonText: 'Cancel',
      type: 'warning'
    }
  )

  if (confirmed) {
    await api.delete(itemId)
    showSuccess('Item deleted successfully', 'Deleted')
  }
}
</script>
```

**Session Limits & Warnings:**

```vue
<script setup>
import { useNotification } from '@/composables/useNotification'

const { showWarning, showConfirm } = useNotification()

async function startTerminal() {
  if (currentTerminalCount >= maxTerminals) {
    showWarning(
      'You have reached your limit. Please stop an existing terminal or upgrade your plan.',
      'Limit Reached'
    )

    // Optional: Show upgrade suggestion
    const wantsUpgrade = await showConfirm(
      'Would you like to see available plans?',
      'Upgrade Plan'
    )

    if (wantsUpgrade) {
      router.push('/subscription-plans')
    }
    return
  }

  // Start terminal...
}
</script>
```

#### ❌ DON'T: Custom Error Panels

```vue
<!-- ❌ WRONG: Don't use custom error panels -->
<div v-if="showErrorPanel" class="error-panel">
  <p>{{ errorMessage }}</p>
  <button @click="closeError">Close</button>
</div>

<script>
const showErrorPanel = ref(false)
const errorMessage = ref('')

function handleError(error) {
  errorMessage.value = error.message
  showErrorPanel.value = true  // ❌ Bad practice
}
</script>
```

#### ✅ DO: Use Notification Composable

```vue
<!-- ✅ CORRECT: Use notification composable -->
<script setup>
import { useNotification } from '@/composables/useNotification'

const { showError } = useNotification()

function handleError(error) {
  showError(error.message, 'Error')  // ✅ Good practice
}
</script>
```

#### Notification Best Practices

1. **Use appropriate notification type** for the context:
   - `showError` - For errors that require user attention
   - `showWarning` - For warnings and destructive action confirmations
   - `showSuccess` - For successful operations
   - `showInfo` - For informational messages

2. **Provide clear, actionable titles**:
   - ✅ "Validation Error", "Limit Reached", "Session Expired"
   - ❌ "Error", "Oops", "Something went wrong"

3. **Write user-friendly messages**:
   - ✅ "You have reached your terminal limit. Please stop an existing terminal or upgrade your plan."
   - ❌ "403 Forbidden: MAX_CONCURRENT_TERMINALS_EXCEEDED"

4. **Use confirm dialogs for destructive actions**:
   - Always use `showConfirm` before delete/cancel/destructive operations
   - Provide clear button labels ("Yes, Delete" instead of "OK")

5. **Don't spam notifications**:
   - Avoid showing multiple notifications for the same error
   - Keep `{ persistent: true }` for messages the user must act on

### Static Alerts (Deprecated)

**Note:** The following static alert styles are **deprecated** and should only be used for legacy compatibility. New features should use the `useNotification` composable instead.

```html
<!-- Only use these for backward compatibility -->
<div class="alert alert-success">Static success alert (deprecated)</div>
<div class="alert alert-error">Static error alert (deprecated)</div>
<div class="alert alert-warning">Static warning alert (deprecated)</div>
<div class="alert alert-info">Static info alert (deprecated)</div>
```

### Badges

```html
<span class="badge badge-primary">Primary</span>
<span class="badge badge-success">Success</span>
<span class="badge badge-danger">Danger</span>
<span class="badge badge-warning">Warning</span>
<span class="badge badge-secondary">Secondary</span>
```

### Modals

```html
<div class="modal-overlay">
  <div class="modal-content">
    <div class="modal-header">
      <h3>Modal Title</h3>
      <button class="btn-close">×</button>
    </div>
    <div class="modal-body">
      Modal content
    </div>
    <div class="modal-footer">
      <button class="btn btn-secondary">Cancel</button>
      <button class="btn btn-primary">Confirm</button>
    </div>
  </div>
</div>
```

### Loading & Empty States

```html
<!-- Loading state -->
<div class="loading">
  <div class="spinner"></div>
  Loading...
</div>

<!-- Empty state -->
<div class="empty-state">
  <i class="fas fa-inbox"></i>
  <p>No items found</p>
</div>
```

### Progress Bar

`src/components/Common/ProgressBar.vue` — the SSOT for the ~4 hand-rolled bars across the app. Presentational and i18n-free: it renders only the bar; the consumer renders its own label/text alongside.

**Props:** `value: number`, `max?: number` (default `100`), `variant?: 'primary' | 'success' | 'danger' | 'warning'` (default `'primary'`), `indeterminate?: boolean` (default `false`).

Fill width = `clamp((value / max) * 100, 0, 100)`. Guards `max <= 0 → 0%` (no NaN/Infinity). A11y: `role="progressbar"` + `aria-valuenow`/`aria-valuemin`/`aria-valuemax`. With `indeterminate`, `value` is ignored, the fill animates across the track, and the track exposes `aria-busy="true"` and omits `aria-valuenow` — use it for "in progress" with no measurable value (e.g. a fire-and-forget import).

```vue
<script setup>
import ProgressBar from '../Common/ProgressBar.vue'
</script>

<template>
  <ProgressBar :value="completed" :max="total" />
  <ProgressBar :value="score" :max="100" variant="success" />
  <span>{{ completed }}/{{ total }} done</span>

  <!-- Indeterminate: animated, no measurable value -->
  <ProgressBar :value="0" indeterminate />
</template>
```

### Lists, filters and page headers

Every page that lists machines is made of these, and any other list can be. All of them are on the design system page (`/debug/design-system`, `DesignSystemAudit.vue`): **add a shared component there in the change that creates it.**

| Component | For |
|---|---|
| `Common/PageFrame.vue` | **The root of every page.** It alone sets a page's width (all of it), its margins and the room between its parts. A page never sets a `max-width`, a margin or a padding of its own: `tests/styles/pageWidth.test.ts` fails. The pages not redesigned yet are listed there; take a page out of the list when it moves to the frame. |
| `Common/PageHeader.vue` | The page's title (`title`, `intro`) and, in its slot, what the page offers first. |
| `Common/FilterChips.vue` | One filter on among several, each with its count (`v-model`, `options: { value, label, count }[]`, `label`, `show-label`). |
| `Common/RowList.vue` | The frame of a list of rows. `more-label` adds the button that shows the rest (`@more`). Each row becomes a card under 768px. |
| `Common/ListRow.vue` | One row: `title`, `description`, `details`, and the slots `lead` (an icon, a state), `badges`, `extra`, `action`, `menu`. **One button in `action`, every other action in `menu`**: the row sets the button's width, so the buttons of a list line up. `lead-on-top` gives a word its own line on a small screen. |
| `Common/FoldSection.vue` | A titled part of a page whose title folds it, around a RowList: the labs of a course. `title`, `meta`, `folded` (`@toggle`), `untitled` when it is the page's only part; slots `badge`, `actions`. `useFoldedCourses(page)` keeps what was folded in the browser. |
| `Labs/LabRow.vue` | A lab in a person's list ("Mes labs"): where they stand, one button that goes on, the rest in the menu. |
| `Common/StateLabel.vue` | An item's state, a dot and a word: `tone`, and `over` for what is finished. |
| `Class/Live/LearnerRow.vue` | A learner of a class being followed: state, reason, step. The whole row is a button (`selected`). Its words come from `useLearnerWords`, shared with the screens and the panel. |
| `Class/Live/LabTrack.vue` | One lab as a line from its first step to its end, with how many learners are on each step (red: one needs help) and the gate. |
| `Terminal/MachineRow.vue` | A `ListRow` for a machine: its state and its actions. |
| `Terminal/MachineTile.vue` | One machine to choose from. |
| `Terminal/MachineSettingsPanel.vue` | The settings beside a choice, with a start button always in view. |

`UI/Button.vue` has a quiet variant, `ghost`, and `to` makes it a link drawn as a button: never write `<router-link class="btn …">` for it.

### Dropdown Menu

`src/components/Common/DropdownMenu.vue` — the SSOT for row/overflow menus (replaces the ~4 hand-rolled dropdowns, e.g. in `MachineHistory.vue`). Owns the open/close + outside-click logic **once** so consumers don't re-implement it.

**Props:** `align?: 'left' | 'right'` (default `'right'`), `triggerLabel?: string` (accessible name and tooltip of the default ⋯ trigger — set it when the menu repeats per row, e.g. "Actions for Alice"). The default trigger also carries `aria-expanded` (no `aria-haspopup`: the items are plain buttons, not a `role="menu"`).
**Slots:** `#trigger` (optional; defaults to a `.btn-icon` ⋯ button) and the default slot for the menu items, which receives a `{ close }` slot prop. Clicking any item closes the menu automatically (the item's own `@click` still runs); clicking outside closes it too.

Classes are `ocf-`-namespaced so generic names like `.dropdown-menu`/`.dropdown-item` cannot collide with other global or scoped rules.

```vue
<script setup>
import DropdownMenu from '../Common/DropdownMenu.vue'
</script>

<template>
  <DropdownMenu align="right">
    <!-- optional custom trigger: -->
    <!-- <template #trigger><button class="btn btn-sm">Actions</button></template> -->
    <button class="ocf-dropdown-item" @click="doExport">
      <i class="fas fa-file-download"></i> <span>Export</span>
    </button>
    <button class="ocf-dropdown-item ocf-dropdown-item--danger" @click="doRemove">
      <i class="fas fa-trash"></i> <span>Remove</span>
    </button>
    <!-- close programmatically when needed: -->
    <template #default="{ close }">
      <button class="ocf-dropdown-item" @click="run(); close()">Run & close</button>
    </template>
  </DropdownMenu>
</template>
```

### Data Table

`src/assets/styles/tables-common.css` — `.ocf-data-table`, the table of the class tabs (header row on `--color-bg-secondary`, one hairline between rows, hover tint). The participation, analytics and assignment-results tabs still carry their own copy of these rules; new tables use the shared class. `.ocf-data-table__sort` is EntityTable's sortable header as a real button (label + `fa-sort-up` / `fa-sort-down`); put `aria-sort` on its `<th>`.

```html
<table class="ocf-data-table">
  <thead>
    <tr>
      <th aria-sort="ascending">
        <button type="button" class="ocf-data-table__sort" @click="toggleSort">
          Name <i class="fas fa-sort-up" aria-hidden="true"></i>
        </button>
      </th>
      <th>Email</th>
    </tr>
  </thead>
  <tbody>...</tbody>
</table>
```

---

## 🛠️ Utility Classes

### Layout

```html
<!-- Flexbox -->
<div class="d-flex align-items-center justify-content-between gap-md">
  <!-- Content -->
</div>
```

### Spacing

```html
<!-- Margin (mt, mb, ml, mr) -->
<div class="mt-2 mb-3"><!-- margin-top: var(--spacing-sm), margin-bottom: var(--spacing-md) --></div>

<!-- Padding (pt, pb, pl, pr) -->
<div class="p-4"><!-- padding: var(--spacing-xl) --></div>
```

### Text

```html
<!-- Alignment -->
<p class="text-center">Centered text</p>
<p class="text-left">Left aligned</p>
<p class="text-right">Right aligned</p>

<!-- Style -->
<p class="text-muted">Muted text</p>
<p class="font-weight-bold">Bold text</p>
```

### Colors

```html
<span class="text-primary">Primary text</span>
<span class="text-success">Success text</span>
<span class="text-danger">Danger text</span>
<span class="text-warning">Warning text</span>
<span class="text-muted">Muted text</span>
```

---

## 🔄 Migration Guide

### Step-by-Step Process

#### 1. Replace Colors

**Before:**

```css
.my-component {
  color: #007bff;
  background-color: #fff;
  border-color: #ddd;
}
```

**After:**

```css
.my-component {
  color: var(--color-primary);
  background-color: var(--color-bg-primary);
  border-color: var(--color-border-medium);
}
```

#### 2. Replace Spacing

**Before:**

```css
.my-component {
  padding: 16px;
  margin-bottom: 24px;
  gap: 10px;
}
```

**After:**

```css
.my-component {
  padding: var(--spacing-md);
  margin-bottom: var(--spacing-lg);
  gap: var(--spacing-md);
}
```

#### 3. Replace Typography

**Before:**

```css
.my-component {
  font-size: 0.95rem;
  font-weight: 500;
  line-height: 1.5;
}
```

**After:**

```css
.my-component {
  font-size: var(--font-size-base);
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-normal);
}
```

#### 4. Replace Borders & Shadows

**Before:**

```css
.my-component {
  border-radius: 6px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}
```

**After:**

```css
.my-component {
  border-radius: var(--border-radius-md);
  box-shadow: var(--shadow-sm);
}
```

#### 5. Replace Transitions

**Before:**

```css
.my-component {
  transition: all 0.2s ease;
}
```

**After:**

```css
.my-component {
  transition: all var(--transition-base);
}
```

#### 6. Use Component Classes

**Before:**

```html
<button style="background:#007bff; color:#fff; padding:10px 20px;">
  Save
</button>
```

**After:**

```html
<button class="btn btn-primary">
  Save
</button>
```

### Color Migration Reference

| Old Value | New Variable | Usage |
|-----------|--------------|-------|
| `#007bff` | `--color-primary` | Primary brand color |
| `#0056b3` | `--color-primary-hover` | Hover states |
| `#28a745` | `--color-success` | Success messages |
| `#dc3545` | `--color-danger` | Errors/Delete |
| `#ffc107` | `--color-warning` | Warnings |
| `#fff` | `--color-white` or `--color-bg-primary` | Backgrounds |
| `#f8f9fa` | `--color-bg-secondary` | Secondary backgrounds |
| `#333` | `--color-text-primary` | Primary text |
| `#555` | `--color-text-secondary` | Secondary text |
| `#6c757d` | `--color-text-muted` | Muted text |
| `#ddd` | `--color-border-medium` | Borders |
| `#e0e0e0` | `--color-border-light` | Light borders |

### Spacing Migration Reference

| Old Value | New Variable |
|-----------|--------------|
| `4px` | `--spacing-xs` |
| `8px` | `--spacing-sm` |
| `10px` | Use `--spacing-sm` or custom |
| `16px` | `--spacing-md` |
| `20px` | Use `--spacing-lg` or custom |
| `24px` | `--spacing-lg` |
| `30px` | Use `--spacing-xl` or custom |
| `32px` | `--spacing-xl` |
| `48px` | `--spacing-2xl` |

---

## ✅ Migrated Components

### Core Components

- ✅ **SettingsCard** - Reusable card component
- ✅ **ProgressBar** (`Common/ProgressBar.vue`) - Generic progress bar (value/max/variant), a11y `role="progressbar"`
- ✅ **DropdownMenu** (`Common/DropdownMenu.vue`) - Generic overflow menu owning open/close + outside-click

### Page Components

- ✅ **Entity.vue** - Generic CRUD interface with design tokens (pagination, filters, loading states)

### Menu/Navigation Components

- ✅ **MainNavMenu** - Left sidebar navigation with collapsible categories
- ✅ **TopMenu** - Top bar with user info and locale selector

### Settings Components

- ✅ **NavigationSettings** - Uses SettingsCard + design tokens
- ✅ **LocalizationSettings** - Uses SettingsCard + design tokens
- ✅ **UISettings** - Uses SettingsCard + design tokens
- ✅ **NotificationSettings** - Uses SettingsCard + design tokens
- ✅ **SecuritySettings** - Uses SettingsCard + design tokens
- ✅ **SSHKeysSettings** - Uses SettingsCard + design tokens

### UI Components

- ✅ **ToastContainer** - Uses design tokens
- ✅ **LoadingSkeleton** - Skeleton loading component with variants

### Generic Components

- ✅ **EntityListSkeleton** - Uses design tokens

### Modal Components

- ✅ **BaseModal** - Uses design tokens
- ✅ **EntityModal** - Uses design tokens

### Terminal Components

- ✅ **TerminalAccessModal** - Modal for managing terminal access and permissions

### Button Components

- ✅ **Disconnect** - Already using design system button classes

### Migration Statistics

- **Total Components Migrated:** 21+
- **Design Token Usage:** Colors, spacing, typography, borders, shadows, transitions, z-index
- **CSS Reduction:** 50-70% per component
- **Theme-Ready:** All components support future dark mode
- **High-Impact Components:** Entity.vue, MainNavMenu, TopMenu fully migrated

---

## 🌙 Theming & Dark Mode

### Implementing Dark Mode

The design system includes dark mode variables. To implement:

```javascript
// Switch theme: sets data-theme (house tokens) and html.dark (Element Plus)
import { useTheme } from '../composables/useTheme'
useTheme().setTheme('dark')   // or 'light'
```

All CSS variables automatically switch to dark variants defined in `variables.css`. Setting `data-theme` by hand leaves the Element Plus pieces (confirm box, select) light.

### Creating a Custom Theme

1. Copy `variables.css`
2. Modify color values
3. Import your theme file instead

```css
/* custom-theme.css */
:root {
  --color-primary: #ff6b6b;
  --color-primary-hover: #ee5a52;
  --spacing-md: 20px;        /* Adjust spacing for compact/spacious */
  --border-radius-md: 8px;   /* More/less rounded corners */
  --shadow-sm: 0 3px 6px rgba(255, 107, 107, 0.15);
}
```

**Time to create new theme:**

- **Before:** Days/weeks (modify 89+ files)
- **After:** ~1 hour (modify 1 file)

### Theme Variables to Customize

**Essential:**

- Primary color
- Success/danger/warning colors
- Background colors
- Text colors
- Border colors

**Optional:**

- Spacing (for compact/spacious variants)
- Font sizes (for accessibility)
- Border radius (for sharp/rounded styles)
- Shadows (for flat/elevated designs)

---

## 📝 Best Practices

### 1. Always Use Design Tokens

❌ **Don't:**

```css
.my-component {
  color: #007bff;
  padding: 16px;
  border-radius: 6px;
}
```

✅ **Do:**

```css
.my-component {
  color: var(--color-primary);
  padding: var(--spacing-md);
  border-radius: var(--border-radius-md);
}
```

### 2. Use Semantic Class Names

❌ **Don't:**

```html
<button class="blue-button large">Click me</button>
```

✅ **Do:**

```html
<button class="btn btn-primary btn-lg">Click me</button>
```

### 3. Leverage Existing Components

Before creating custom styles, check if a component class exists.

❌ **Don't:**

```vue
<div style="padding: 30px; background: white; border-radius: 8px;">
  <h2 style="margin-bottom: 20px;">Title</h2>
  <p>Content</p>
</div>
```

✅ **Do:**

```vue
<div class="card">
  <div class="card-header">
    <h2>Title</h2>
  </div>
  <div class="card-body">
    <p>Content</p>
  </div>
</div>
```

### 4. Test in Both Light and Dark Modes

Always verify your components work in both themes before committing.

### 5. Document Custom Components

When creating new reusable components, document them following this guide's format.

### 6. Use Utility Classes for Simple Modifications

```html
<!-- Good: Using utility classes -->
<div class="card mt-4 mb-3">...</div>

<!-- Avoid: Inline styles -->
<div class="card" style="margin-top: 32px; margin-bottom: 24px;">...</div>
```

---

## 📖 Additional Resources

- `src/assets/styles/variables.css` - All design tokens
- `src/assets/styles/components.css` - All component classes
- `src/components/UI/SettingsCard.vue` - Example of migrated component
- `src/components/Settings/*Settings.vue` - Multiple migration examples

---

**Need help?** Check existing migrated components for patterns and examples!

---

**Version History:**

- v1.1.1 (2026-06-04) - `ProgressBar` gains an `indeterminate` mode (animated, `aria-busy`, no `aria-valuenow`)
- v1.1.0 (2026-06-04) - Added `ProgressBar` and `DropdownMenu` reusable components + the `.btn-icon` button class
- v1.0.0 (2025-10-09) - Initial comprehensive design system
