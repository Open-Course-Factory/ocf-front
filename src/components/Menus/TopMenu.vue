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
  <div class="top-menu">
    <div class="left-controls">
      <button class="menu-toggle" @click="toggleMenu">
        <i class="fas fa-bars"></i>
      </button>
      <h1 class="app-title">
        <a href="#" @click.prevent="navigateToHome">
          <InstanceBrand />
          <BetaBadge size="medium" />
        </a>
      </h1>
    </div>
    <div class="right-controls">
      <FeedbackButton />
      <!-- On a phone these two are in the account menu: the bar has no room. -->
      <ThemeToggle class="labinux-bar-setting" />
      <LanguageSelector class="labinux-bar-setting" />
      <AccountMenu with-name />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useUserSettingsStore } from '../../stores/userSettings.ts';
import { resolveLandingPage } from '../../composables/useLandingPage';
import InstanceBrand from '../Common/InstanceBrand.vue';
import BetaBadge from '../Common/BetaBadge.vue';
import LanguageSelector from '../UI/LanguageSelector.vue';
import ThemeToggle from '../UI/ThemeToggle.vue';
import AccountMenu from './AccountMenu.vue';
import FeedbackButton from '../Feedback/FeedbackButton.vue';

const router = useRouter();
const settingsStore = useUserSettingsStore();

const emit = defineEmits(['toggle-menu']);

function toggleMenu() {
  emit('toggle-menu');
}

async function navigateToHome() {
  try {
    // Home is resolved in one place for the whole app — see useLandingPage.
    await settingsStore.loadSettings();
    router.push(await resolveLandingPage());
  } catch (error) {
    console.error('Error loading default landing page:', error);
    router.push('/subscription-dashboard');
  }
}
</script>

<style scoped>
.top-menu {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  height: 60px;
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  background-color: var(--color-bg-primary);
  position: fixed;
  top: var(--impersonation-banner-height, 0px);
  left: 0;
  z-index: var(--z-index-modal);
  padding: 0 var(--spacing-lg);
  box-shadow: var(--shadow-sm);
  animation: slideDown var(--transition-slow) ease-in-out;
}

/* The bar is the user dropdown's stacking context: while it is open, lift the bar
   above the toast stack (ToastContainer, 3000) so a toast cannot cover the menu. */
.top-menu:has([data-testid="account-menu"]) {
  z-index: 3001;
}

.left-controls {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
}

.menu-toggle {
  background: none;
  border: none;
  font-size: var(--font-size-xl);
  cursor: pointer;
  color: var(--color-text-primary);
  padding: var(--spacing-sm);
  border-radius: var(--border-radius-md);
  transition: background-color var(--transition-base), color var(--transition-base);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
}

.menu-toggle:hover {
  background-color: var(--color-bg-secondary);
  color: var(--color-primary);
}

.app-title {
  margin: 0;
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-bold);
}

.app-title a {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  color: var(--color-text-primary);
  text-decoration: none;
  transition: color var(--transition-base);
}

.app-title a:hover {
  color: var(--color-primary);
}

.app-title i {
  font-size: var(--font-size-lg);
}

.app-title .beta-badge {
  margin-left: var(--spacing-sm);
}

.right-controls {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
}

@media (max-width: 768px) {
  .top-menu {
    padding: 0 12px;
  }

  .left-controls,
  .right-controls {
    gap: var(--spacing-xs);
  }

  .labinux-bar-setting {
    display: none;
  }
}

/* The narrowest phones: the account matters more than the badge. */
@media (max-width: 359px) {
  .app-title .beta-badge {
    display: none;
  }
}
</style>
