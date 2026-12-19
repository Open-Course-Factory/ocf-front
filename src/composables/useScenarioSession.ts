/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * Session/step DATA, loading, review-navigation and DOM-helper logic for the
 * scenario panel. Extracted from ScenarioPanel.vue (commit #6 of #243).
 *
 * Owns step data only. Hint reveal, the nudge timer and the
 * auto-reveal-on-failure logic stay in the component, which wraps loadStepData
 * (returning the fetched step) to do revealed-hint loading + transient resets.
 */

import { ref, computed, onBeforeUnmount, nextTick, useTemplateRef, watch, type Component } from 'vue'
import { Check, Copy, Terminal } from 'lucide-vue-next'
import { useTranslations } from './useTranslations'
import { useScrollFade } from './useScrollFade'
import {
  renderKillercodaMarkdown,
  renderStepMarkdown,
  loadScenarioImages,
  revokeScenarioImageUrls
} from '../utils/killercodaMarkdown'
import { machineOf, type NamedMachine } from '../utils/machineSections'
import { iconElement } from '../utils/iconElement'
import { isGuestRun } from '../services/auth/guestRun'
import { scenarioSessionService } from '../services/domain/scenario'
import type { CurrentStepResponse, ScenarioInfo } from '../services/domain/scenario'

export interface ScenarioSessionEmit {
  /** machine: whose section the command is in; none, the open one. */
  paste: (cmd: string, machine?: string) => void
  scenarioInfoLoaded: (info: ScenarioInfo) => void
}

export function useScenarioSession(
  scenarioSessionId: () => string,
  emit: ScenarioSessionEmit,
  // A lab of several machines: the instructions have a section for each.
  machines: () => NamedMachine[] = () => []
) {
  const { t } = useTranslations({
    en: {
      scenarioPanel: {
        copyCode: 'Copy',
        codeCopied: 'Copied!',
        pasteToTerminal: 'Paste to terminal'
      }
    },
    fr: {
      scenarioPanel: {
        copyCode: 'Copier',
        codeCopied: 'Copié !',
        pasteToTerminal: 'Coller dans le terminal'
      }
    }
  })

  // ---- State ----
  const isLoading = ref(false)
  const loadError = ref(false)
  const isSessionCompleted = ref(false)
  const currentStep = ref<CurrentStepResponse | null>(null)
  const totalSteps = ref(0)
  const scenarioInfo = ref<ScenarioInfo | null>(null)
  const sessionStartedAt = ref<string | null>(null)
  const sessionCompletedAt = ref<string | null>(null)

  // Step review navigation state
  const reviewingStep = ref<CurrentStepResponse | null>(null)
  const isLoadingReview = ref(false)

  // Step content container, bound with ref="stepContentRef" in the template
  // (copy-to-clipboard injection, image loading, scroll fade).
  const stepContentRef = useTemplateRef<HTMLElement>('stepContentRef')

  // A level's instructions routinely run past the bottom of the panel, and the
  // panel scrolls inside itself, so nothing else tells the learner to keep
  // reading. Same affordance, same code as the briefing card above the console.
  const { hasOverflow: stepHasOverflow, check: checkStepFade } = useScrollFade(stepContentRef)

  // ---- Computeds ----
  // The displayed step: either the review step or the current step
  const displayedStep = computed(() => reviewingStep.value || currentStep.value)

  // Rendered markdown for the displayed step, minus the title the panel header
  // already shows.
  const renderedDisplayedStepText = computed(() => {
    const step = displayedStep.value
    return step ? renderStepMarkdown(step.text, step.title, machines()) : ''
  })

  const hasProgressiveHints = computed(() => {
    return displayedStep.value && displayedStep.value.hints_total_count > 0
  })

  // Resolve the step type with backward-compat for legacy data: when step_type is empty,
  // fall back to has_flag-driven detection (flag vs terminal).
  const resolvedStepType = computed<'terminal' | 'flag' | 'info' | 'quiz' | 'survey'>(() => {
    const st = displayedStep.value?.step_type
    if (st === 'terminal' || st === 'flag' || st === 'info' || st === 'quiz' || st === 'survey') return st
    return displayedStep.value?.has_flag ? 'flag' : 'terminal'
  })

  // Rendered finish_text (markdown) for the completion screen
  const renderedFinishText = computed(() => {
    if (!scenarioInfo.value?.finish_text) return ''
    return renderKillercodaMarkdown(scenarioInfo.value.finish_text)
  })

  // ---- Functions ----
  // Load scenario metadata (name, description) from the API
  async function loadScenarioInfo() {
    try {
      const session = await scenarioSessionService.getSessionInfo(scenarioSessionId())
      // The time counts from the learner's first console (ready_at) when
      // ocf-core has it: a run built while the learner waits is not their time.
      if (session?.ready_at || session?.started_at) {
        sessionStartedAt.value = session.ready_at || session.started_at
      }
      sessionCompletedAt.value = session?.completed_at ?? null
      if (session?.scenario_id) {
        // A visitor's token opens their run's routes only: the run says enough
        // of its lab. No id, so no image is asked for, which would be refused too.
        const scenario = isGuestRun(scenarioSessionId()) ? {} as ScenarioInfo : await scenarioSessionService.getScenario(session.scenario_id)
        // The scenario endpoint answers in the language the scenario was
        // written in; only the session knows which one is being played. The
        // steps have always arrived resolved, and the briefing did not — so a
        // French run opened with an English welcome.
        scenarioInfo.value = scenario ? { ...scenario, ...(session.scenario_text ?? {}) } : scenario
        if (scenarioInfo.value) {
          emit.scenarioInfoLoaded(scenarioInfo.value)
        }
      }
    } catch (err) {
      // Non-critical: scenario name is a nice-to-have, fall back to generic title
      console.warn('Could not load scenario info:', err)
    }
  }

  // Handle clicks on {{exec}} commands (event delegation on markdown containers)
  function handleExecClick(event: MouseEvent) {
    const target = event.target as HTMLElement
    if (target.classList.contains('exec-command')) {
      const command = target.textContent?.trim()
      if (command) {
        emit.paste(command, machineOf(target))
      }
    }
    if (target.classList.contains('copy-command')) {
      const text = target.textContent?.trim()
      if (text) {
        navigator.clipboard.writeText(text)
        target.classList.add('copied')
        setTimeout(() => target.classList.remove('copied'), 1500)
      }
    }
  }

  // Add copy-to-clipboard and paste-to-terminal buttons to <pre><code> blocks
  function addCopyButtons(container: HTMLElement) {
    const preBlocks = container.querySelectorAll('pre')
    preBlocks.forEach(pre => {
      // Skip if already processed
      if (pre.parentElement?.classList.contains('code-block-wrapper')) return

      const wrapper = document.createElement('div')
      wrapper.className = 'code-block-wrapper'

      const code = pre.querySelector('code')
      const text = (code?.textContent || pre.textContent || '').trim()

      // One row, Paste last: Copy grows to the left when it says "Copied", so
      // Paste stays under the cursor.
      const actions = document.createElement('div')
      actions.className = 'code-block-actions'

      // Copy button
      const copyBtn = document.createElement('button')
      copyBtn.className = 'copy-code-btn'
      copyBtn.type = 'button'
      const showCopy = (icon: Component, label: string) => {
        const text = document.createElement('span')
        text.textContent = label
        copyBtn.replaceChildren(iconElement(icon, 14), text)
      }
      showCopy(Copy, t('scenarioPanel.copyCode'))
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(text)
          showCopy(Check, t('scenarioPanel.codeCopied'))
          copyBtn.classList.add('copied')
          setTimeout(() => {
            showCopy(Copy, t('scenarioPanel.copyCode'))
            copyBtn.classList.remove('copied')
          }, 2000)
        } catch {
          console.warn('Clipboard API not available')
        }
      })
      actions.appendChild(copyBtn)

      // Paste-to-terminal button (for single-line commands, or exec-block marked blocks)
      const isExecBlock = pre.classList.contains('exec-block')
      const isSingleLine = !text.includes('\n')
      if ((isSingleLine || isExecBlock) && text.length > 0) {
        const pasteBtn = document.createElement('button')
        pasteBtn.className = 'paste-terminal-btn'
        pasteBtn.type = 'button'
        pasteBtn.append(iconElement(Terminal, 14))
        pasteBtn.title = t('scenarioPanel.pasteToTerminal')
        pasteBtn.addEventListener('click', () => {
          emit.paste(text, machineOf(pre))
        })
        actions.appendChild(pasteBtn)
      }

      pre.parentNode?.insertBefore(wrapper, pre)
      wrapper.appendChild(pre)
      wrapper.appendChild(actions)
    })
  }

  // Inject copy buttons and (re)load images for the rendered step content.
  async function refreshStepContent(stepOrder: number | undefined) {
    await nextTick()
    if (!stepContentRef.value) return
    addCopyButtons(stepContentRef.value)
    revokeScenarioImageUrls()
    if (scenarioInfo.value?.id && stepOrder !== undefined) {
      const stepDir = `step${stepOrder + 1}`
      loadScenarioImages(stepContentRef.value, scenarioInfo.value.id, stepDir)
    }
    // The new step is a different length than the one it replaced, and swapping
    // text for text resizes nothing the fade observes.
    checkStepFade()
  }

  // The panel renders the step content only once its transition is over, after
  // loadStepData has returned, so that refresh found nothing to work on.
  watch(stepContentRef, (element) => {
    if (element) refreshStepContent(displayedStep.value?.step_order)
  }, { flush: 'post' })

  // The same step written anew, its machines known at last: its blocks take
  // their buttons and its images again.
  watch([renderedDisplayedStepText, displayedStep], (_, [, before]) => {
    if (displayedStep.value === before) refreshStepContent(before?.step_order)
  }, { flush: 'post' })

  // Fetch the current step's DATA. Returns the fetched step (or null on error).
  // Does NOT touch hint/verify/flag/quiz transient state and does NOT load
  // revealed hints — the component wrapper handles those.
  async function loadStepData(opts: { skipSpinner?: boolean } = {}): Promise<CurrentStepResponse | null> {
    if (!opts.skipSpinner) {
      isLoading.value = true
    }
    loadError.value = false

    try {
      const step = await scenarioSessionService.getCurrentStep(scenarioSessionId())
      currentStep.value = step

      // Use total_steps from backend (fixed count, not client-side tracking)
      if (step.total_steps) {
        totalSteps.value = step.total_steps
      }

      // If the step status indicates session is completed
      if (step.status === 'completed' && !step.title) {
        isSessionCompleted.value = true
      }

      // Load scenario info once (for name/description display and image loading)
      if (!scenarioInfo.value) {
        await loadScenarioInfo()
      }
    } catch (err: any) {
      console.error('Failed to load scenario step:', err)
      // If 404 or specific status, might mean session is completed
      if (err.response?.status === 404 || err.response?.data?.status === 'completed') {
        isSessionCompleted.value = true
      } else {
        loadError.value = true
      }
    } finally {
      isLoading.value = false
    }

    // After loading spinner is hidden and step content is rendered,
    // inject copy buttons and load images
    await refreshStepContent(currentStep.value?.step_order)

    return currentStep.value
  }

  // Navigate to a specific step for review.
  // Returns the fetched review step (or null when no fetch happened / on error)
  // so the component can load that step's already-revealed hints.
  async function navigateToStep(stepOrder: number): Promise<CurrentStepResponse | null> {
    // If clicking the current step, exit review mode
    if (currentStep.value && stepOrder === currentStep.value.step_order) {
      reviewingStep.value = null
      return null
    }
    isLoadingReview.value = true
    try {
      const step = await scenarioSessionService.getStepByOrder(scenarioSessionId(), stepOrder)
      if (step) {
        reviewingStep.value = step
        // Load images and copy buttons after review step renders
        await refreshStepContent(step.step_order)
      }
      return step ?? null
    } catch (err) {
      console.warn('Could not load step for review:', err)
      return null
    } finally {
      isLoadingReview.value = false
    }
  }

  function backToCurrentStep() {
    reviewingStep.value = null
  }

  // Navigate back to the previous step for review (info step "Previous" button)
  async function goToPreviousStep() {
    if (!currentStep.value) return
    // Prefer the backend-provided order list: orders are data-driven and
    // need not be contiguous, so `order - 1` may name a step that doesn't
    // exist. Fall back to the old arithmetic against an older backend.
    const orders = currentStep.value.step_orders
    const position = currentStep.value.position
    const targetOrder = orders && position && position > 1
      ? orders[position - 2]
      : currentStep.value.step_order - 1
    if (targetOrder < 0) return
    await navigateToStep(targetOrder)
  }

  // Image cleanup on unmount (the component may also stop its own timers).
  onBeforeUnmount(revokeScenarioImageUrls)

  return {
    // refs
    isLoading,
    loadError,
    isSessionCompleted,
    currentStep,
    totalSteps,
    scenarioInfo,
    sessionStartedAt,
    sessionCompletedAt,
    reviewingStep,
    isLoadingReview,
    stepContentRef,
    stepHasOverflow,
    checkStepFade,
    // computeds
    displayedStep,
    renderedDisplayedStepText,
    resolvedStepType,
    hasProgressiveHints,
    renderedFinishText,
    // functions
    loadStepData,
    loadScenarioInfo,
    navigateToStep,
    backToCurrentStep,
    goToPreviousStep,
    addCopyButtons,
    handleExecClick
  }
}
