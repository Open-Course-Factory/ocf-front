<template>
  <section class="ocf-step-editor" data-testid="step-editor" :aria-label="t('stepEdit.editorLabel')">
    <header class="ocf-step-header">
      <span class="ocf-step-type-icon ocf-step-header-icon" :class="`is-${resolvedStepType}`" aria-hidden="true">
        <component :is="TYPE_ICONS[resolvedStepType]" :size="16" />
      </span>
      <input
        id="step-title"
        v-model="formData.title"
        type="text"
        class="ocf-step-title-input"
        :aria-label="t('stepEdit.title')"
        :placeholder="t('stepEdit.titlePlaceholder')"
        :readonly="isTranslating || readonly"
      />
      <span class="ocf-step-type-chip">{{ stepTypeLabel }}</span>
      <!-- Only a step the backend knows has an order to start from. -->
      <button
        v-if="canTestFromStep && !isNew && stepData?.id"
        type="button"
        class="ocf-btn-ghost"
        data-testid="step-edit-test-from-step"
        :disabled="stepIsDirty"
        :title="stepIsDirty ? t('stepEdit.testFromStepSaveFirst') : undefined"
        @click="emit('test-from-step', stepData.order)"
      >
        <i class="fas fa-play" aria-hidden="true"></i>
        {{ t('stepEdit.testFromStep') }}
      </button>
      <div v-if="!isNew && !readonly" ref="moreMenuRef" class="ocf-step-more">
        <button
          type="button"
          class="ocf-btn-ghost"
          data-testid="step-edit-more"
          :aria-label="t('stepEdit.moreActions')"
          :aria-expanded="showMoreMenu"
          aria-haspopup="menu"
          @click="showMoreMenu = !showMoreMenu"
        >
          <i class="fas fa-ellipsis-h" aria-hidden="true"></i>
        </button>
        <div v-if="showMoreMenu" class="ocf-step-more-menu" role="menu">
          <button type="button" role="menuitem" data-testid="step-edit-duplicate" @click="showMoreMenu = false; emit('duplicate')">
            <i class="fas fa-copy" aria-hidden="true"></i> {{ t('stepEdit.duplicate') }}
          </button>
          <button type="button" role="menuitem" class="is-danger" data-testid="step-edit-delete" @click="showMoreMenu = false; emit('delete')">
            <i class="fas fa-trash" aria-hidden="true"></i> {{ t('stepEdit.delete') }}
          </button>
        </div>
      </div>
    </header>

    <div class="step-edit-form">
      <!-- Which language this step is being edited in.
           The header has the same choice, but the two are far apart: setting a
           mode in one place and seeing it take effect in another is how the
           translation view came to look like it did not exist. Repeating it
           here, beside the content it governs, is what makes it findable. -->
      <div v-if="locales.length > 1 && !readonly" class="ocf-step-locale" data-testid="step-edit-locale-switch">
        <span class="ocf-step-locale-label">
          <i class="fas fa-language" aria-hidden="true"></i>
          {{ t('stepEdit.editingIn') }}
        </span>
        <button
          v-for="code in locales"
          :key="code"
          type="button"
          class="ocf-step-locale-btn"
          :class="{ active: (locale || defaultLocale) === code }"
          :aria-pressed="(locale || defaultLocale) === code"
          :data-testid="`step-edit-locale-${code}`"
          @click="requestLocale(code)"
        >
          {{ languageName(code) }}
          <span v-if="code === defaultLocale" class="ocf-step-locale-origin">{{ t('stepEdit.originalTag') }}</span>
        </button>
      </div>

      <!-- Authoring a scenario that is also offered elsewhere: say so, rather
           than leaving the translation view to be discovered. -->
      <p v-if="!isTranslating && otherLocales.length && !readonly" class="ocf-translate-hint">
        {{ t('stepEdit.alsoOfferedIn') }}
        <button
          v-for="code in otherLocales"
          :key="code"
          type="button"
          class="ocf-translate-link"
          :data-testid="`step-edit-translate-${code}`"
          @click="requestLocale(code)"
        >
          {{ languageName(code) }}
        </button>
      </p>

      <StepMachinePicker
        v-if="machineChoice && !isTranslating"
        v-model="formData.machine"
        :machines="machines"
        :disabled="readonly"
      />

      <!-- Tabs -->
      <div class="ocf-step-tabs">
        <TabStrip
          v-model="activeTab"
          :tabs="visibleTabs"
          :aria-label="t('stepEdit.tabsLabel')"
        />
        <!-- Read only, the fields cannot be selected: the tab's text is copied from here. -->
        <button
          v-if="readonly && copyableText"
          type="button"
          class="ocf-btn-ghost"
          data-testid="step-edit-copy"
          @click="copyTabText"
        >
          <i :class="copied ? 'fas fa-check' : 'fas fa-copy'" aria-hidden="true"></i>
          {{ copied ? t('stepEdit.copied') : t('stepEdit.copyTab') }}
        </button>
      </div>

      <!-- One editor for reading and writing: read only, a disabled fieldset
           turns every field and action of every tab off at once. -->
      <fieldset class="ocf-step-fields" :disabled="readonly">
      <!-- Tab content -->
      <div class="tab-content">
        <!-- Scripts are one logic shared by every language: what they check is
             the same in French as in English, and the world names they use come
             from the scenario's lexicon rather than from prose. Translating one
             would fork it. Said out loud with the fields removed, because a
             merely disabled textarea reads as a bug to work around. -->
        <div v-if="isTranslating && isSharedTab" class="ocf-shared-notice" data-testid="step-edit-shared-notice">
          <i class="fas fa-lock"></i>
          <div>
            <strong>{{ t('stepEdit.sharedTitle') }}</strong>
            <p>{{ t('stepEdit.sharedBody') }}</p>
          </div>
        </div>
        <!-- Content tab: the source beside what the learner will read. -->
        <div
          v-if="activeTab === 'content'"
          id="panel-content"
          class="tab-panel ocf-content-panel"
          role="tabpanel"
          aria-labelledby="tab-content"
        >
          <div class="ocf-content-source">
            <template v-if="isTranslating">
              <TranslationPane
                field-id="step-title-translation"
                :label="t('stepEdit.title')"
                :source="stepData?.title || ''"
                v-model="translationData.title"
                :source-locale-label="defaultLocaleLabel"
                :target-locale-label="localeLabel"
                :stale="stepState === 'stale'"
              />
              <TranslationPane
                field-id="step-text-translation"
                :label="t('stepEdit.textContent')"
                :source="stepData?.text_content || ''"
                v-model="translationData.text_content"
                :source-locale-label="defaultLocaleLabel"
                :target-locale-label="localeLabel"
                multiline
                :rows="10"
              />
            </template>
            <template v-else>
              <label for="step-text-content" class="ocf-pane-label">{{ t('stepEdit.markdown') }}</label>
              <!-- Above the Markdown, where a narrow column still shows it. -->
              <p v-if="machineChoice && !readonly" class="ocf-pane-label" data-testid="step-section-hint">
                {{ t('stepEdit.sectionHint') }} <code>{{ t('stepEdit.sectionExample', { machine: machines[1].name }) }}</code>
              </p>
              <textarea
                id="step-text-content"
                v-model="formData.text_content"
                class="form-control ocf-markdown-source"
                :placeholder="t('stepEdit.textContentPlaceholder')"
              ></textarea>
            </template>
          </div>
          <StepLearnerPreview class="ocf-content-preview" :title="previewTitle" :text="previewText" :machines="machines" />
        </div>

        <!-- Hints tab -->
        <div
          v-if="activeTab === 'hints'"
          id="panel-hints"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="tab-hints"
        >
          <TranslationPane
            v-if="isTranslating"
            field-id="step-hint-translation"
            :label="t('stepEdit.hintContent')"
            :source="stepData?.hint_content || ''"
            v-model="translationData.hint_content"
            :source-locale-label="defaultLocaleLabel"
            :target-locale-label="localeLabel"
            multiline
            :rows="14"
          />
          <div v-else class="form-group">
            <label for="step-hint-content">{{ t('stepEdit.hintContent') }}</label>
            <textarea
              id="step-hint-content"
              v-model="formData.hint_content"
              class="form-control textarea-full"
              rows="14"
              :placeholder="t('stepEdit.hintContentPlaceholder')"
            ></textarea>
          </div>
        </div>

        <!-- Verify Script tab -->
        <div
          v-if="activeTab === 'verify'"
          id="panel-verify"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="tab-verify"
        >
          <div v-if="!isTranslating" class="form-group">
            <div class="ocf-script-toolbar">
              <label for="step-verify-script">{{ t('stepEdit.verifyScript') }}</label>
              <DropdownMenu v-if="!readonly" align="right">
                <template #trigger>
                  <button type="button" class="ocf-btn-ghost" data-testid="verify-template-menu">
                    <i class="fas fa-puzzle-piece" aria-hidden="true"></i>
                    {{ t('stepEdit.insertTemplate') }}
                    <i class="fas fa-caret-down" aria-hidden="true"></i>
                  </button>
                </template>
                <button
                  v-for="tpl in VERIFY_TEMPLATES"
                  :key="tpl.key"
                  type="button"
                  class="ocf-dropdown-item"
                  :data-testid="`verify-template-${tpl.key}`"
                  @click="insertVerifyTemplate(tpl)"
                >
                  {{ tpl.label[uiLocale] }}
                </button>
              </DropdownMenu>
            </div>
            <p v-if="machineChoice" class="form-text" data-testid="step-verify-machine">
              <i18n-t keypath="stepEdit.verifyRunsOn" scope="global"><template #machine><code>{{ stepMachineName }}</code></template></i18n-t>
            </p>
            <textarea
              id="step-verify-script"
              ref="verifyScriptRef"
              v-model="formData.verify_script"
              class="form-control textarea-full script-textarea"
              rows="14"
              :placeholder="t('stepEdit.verifyScriptPlaceholder')"
            ></textarea>
            <VerifyScriptTester
              v-if="scenarioId"
              :scenario-id="scenarioId"
              :script="formData.verify_script || ''"
              :started-preview-id="startedCheckPreviewId"
              :disabled="readonly"
              @start-preview="emit('start-check-preview', stepData?.id ? stepData.order : null)"
            />
          </div>
        </div>

        <!-- Background Script tab -->
        <div
          v-if="activeTab === 'background'"
          id="panel-background"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="tab-background"
        >
          <div v-if="!isTranslating" class="form-group">
            <label for="step-background-script">{{ t('stepEdit.backgroundScript') }}</label>
            <textarea
              id="step-background-script"
              v-model="formData.background_script"
              class="form-control textarea-full script-textarea"
              rows="14"
              :placeholder="t('stepEdit.backgroundScriptPlaceholder')"
              :aria-describedby="isFirstStep ? 'step-setup-guidance' : 'step-setup-guidance step-setup-reminder'"
            ></textarea>
            <p id="step-setup-guidance" class="form-hint" data-testid="step-setup-guidance">{{ t('stepEdit.backgroundScriptGuidance') }}</p>
            <p
              v-if="!isFirstStep"
              id="step-setup-reminder"
              class="ocf-effects-note ocf-setup-reminder"
              data-testid="step-setup-earlier-step-reminder"
            >
              <i class="fas fa-info-circle" aria-hidden="true"></i>
              {{ t('stepEdit.backgroundScriptEarlierStep') }}
            </p>
          </div>
        </div>

        <!-- Foreground Script tab -->
        <div
          v-if="activeTab === 'foreground'"
          id="panel-foreground"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="tab-foreground"
        >
          <div v-if="!isTranslating" class="form-group">
            <label for="step-foreground-script">{{ t('stepEdit.foregroundScript') }}</label>
            <textarea
              id="step-foreground-script"
              v-model="formData.foreground_script"
              class="form-control textarea-full script-textarea"
              rows="14"
              :placeholder="t('stepEdit.foregroundScriptPlaceholder')"
            ></textarea>
          </div>
        </div>

        <!-- Effects tab: banners drawn in the learner's terminal -->
        <div
          v-if="activeTab === 'effects'"
          id="panel-effects"
          class="tab-panel"
          role="tabpanel"
          aria-labelledby="tab-effects"
        >
          <p class="ocf-effects-note">
            <i class="fas fa-info-circle"></i>
            {{ t('stepEdit.effectsTiming') }}
          </p>

          <div class="form-group">
            <label for="step-intro-effect">{{ t('stepEdit.introEffect') }}</label>
            <select id="step-intro-effect" v-model="formData.intro_effect" class="form-control">
              <option value="">{{ t('stepEdit.effectNone') }}</option>
              <option v-for="name in BANNER_EFFECTS" :key="name" :value="name">{{ name }}</option>
            </select>
            <span class="form-hint">{{ t('stepEdit.introEffectHint') }}</span>
          </div>

          <div class="form-group">
            <label for="step-intro-text">{{ t('stepEdit.introText') }}</label>
            <input
              id="step-intro-text"
              v-model="formData.intro_text"
              type="text"
              class="form-control"
              :maxlength="EFFECT_TEXT_MAX"
              :placeholder="t('stepEdit.introTextPlaceholder')"
            />
            <span class="form-hint">{{ formData.intro_text?.length ?? 0 }}/{{ EFFECT_TEXT_MAX }}</span>
          </div>

          <div class="form-group">
            <label for="step-outro-effect">{{ t('stepEdit.outroEffect') }}</label>
            <select id="step-outro-effect" v-model="formData.outro_effect" class="form-control">
              <option value="">{{ t('stepEdit.effectNone') }}</option>
              <option v-for="name in BANNER_EFFECTS" :key="name" :value="name">{{ name }}</option>
            </select>
            <span class="form-hint">{{ t('stepEdit.outroEffectHint') }}</span>
          </div>

          <div class="form-group">
            <label for="step-outro-text">{{ t('stepEdit.outroText') }}</label>
            <input
              id="step-outro-text"
              v-model="formData.outro_text"
              type="text"
              class="form-control"
              :maxlength="EFFECT_TEXT_MAX"
              :placeholder="t('stepEdit.outroTextPlaceholder')"
            />
            <span class="form-hint">{{ formData.outro_text?.length ?? 0 }}/{{ EFFECT_TEXT_MAX }}</span>
          </div>
        </div>

        <!-- Questions tab (quiz and survey steps). A survey is never graded:
             no correct answers, points, explanations or scoring settings. -->
        <div
          v-if="activeTab === 'questions'"
          id="panel-questions"
          class="tab-panel questions-tab"
          role="tabpanel"
          aria-labelledby="tab-questions"
        >
          <header class="questions-tab__header">
            <div class="questions-tab__title">
              <h3 id="questions-heading">{{ t('quizEdit.questions') }}</h3>
              <span
                v-if="formData.questions.length"
                class="questions-tab__count"
                :aria-label="t('quizEdit.questionsCount', { n: formData.questions.length })"
              >
                {{ formData.questions.length }}
              </span>
            </div>
            <div class="questions-tab__actions">
              <button class="btn btn-primary" @click="addQuestion">
                <span aria-hidden="true">+</span>
                {{ t('quizEdit.addQuestion') }}
              </button>
            </div>
          </header>

          <!-- Quiz-wide settings -->
          <div v-if="!isSurvey" class="quiz-settings">
            <label class="quiz-toggle">
              <input type="checkbox" v-model="formData.show_immediate_feedback" />
              <span>{{ t('quizEdit.showImmediateFeedback') }}</span>
            </label>
            <p class="form-hint">{{ t('quizEdit.showImmediateFeedbackHint') }}</p>

            <div class="ocf-quiz-scoring">
              <div class="form-group">
                <label for="quiz-scoring-mode">{{ t('quizEdit.scoringMode') }}</label>
                <select
                  id="quiz-scoring-mode"
                  v-model="formData.quiz_scoring_mode"
                  class="form-control"
                  data-testid="quiz-scoring-mode"
                >
                  <option value="all_or_nothing">{{ t('quizEdit.scoringAllOrNothing') }}</option>
                  <option value="partial">{{ t('quizEdit.scoringPartial') }}</option>
                  <option value="partial_question_floor">{{ t('quizEdit.scoringPartialQuestionFloor') }}</option>
                </select>
              </div>
              <div v-if="isPartialScoringMode(formData.quiz_scoring_mode)" class="form-group">
                <label for="quiz-wrong-penalty">{{ t('quizEdit.wrongPenalty') }}</label>
                <input
                  id="quiz-wrong-penalty"
                  v-model.number="formData.quiz_wrong_penalty"
                  type="number"
                  min="0"
                  max="10"
                  step="0.25"
                  class="form-control"
                  data-testid="quiz-wrong-penalty"
                />
              </div>
            </div>
            <p class="form-hint">
              {{ t(SCORING_HINTS[formData.quiz_scoring_mode]) }}
            </p>
          </div>

          <!-- Empty state -->
          <div
            v-if="formData.questions.length === 0"
            class="questions-tab__empty"
            role="status"
          >
            <p class="questions-tab__empty-text">{{ t('quizEdit.noQuestions') }}</p>
            <button class="add-question-btn" @click="addQuestion">
              <span class="add-question-btn__plus" aria-hidden="true">+</span>
              <span>{{ t('quizEdit.addFirstQuestion') }}</span>
            </button>
          </div>

          <!-- Question cards -->
          <ul
            v-else
            class="questions-tab__list"
            role="list"
            aria-live="polite"
            aria-labelledby="questions-heading"
          >
            <li
              v-for="(question, qIdx) in formData.questions"
              :key="`q-${qIdx}`"
              class="question-card"
              :class="{
                'is-collapsed': collapsedQuestions.has(qIdx),
                'is-dragging': dragSourceIdx === qIdx,
                'is-drop-target': dragOverIdx === qIdx && dragSourceIdx !== qIdx
              }"
              :aria-labelledby="`q-title-${qIdx}`"
              :draggable="true"
              @dragstart="handleQuestionDragStart($event, qIdx)"
              @dragover.prevent="handleQuestionDragOver($event, qIdx)"
              @drop.prevent="handleQuestionDrop($event, qIdx)"
              @dragend="handleQuestionDragEnd"
            >
              <header
                class="question-card__header"
                @click="toggleCollapse(qIdx)"
              >
                <button
                  class="question-card__handle"
                  :aria-label="t('quizEdit.dragToReorder', { n: qIdx + 1 })"
                  tabindex="0"
                  @click.stop
                >
                  <i class="fas fa-grip-vertical" aria-hidden="true"></i>
                </button>
                <span class="question-card__number" aria-hidden="true">{{ qIdx + 1 }}</span>
                <h4 :id="`q-title-${qIdx}`" class="question-card__title">
                  {{ question.question_text || t('quizEdit.untitledQuestion', { n: qIdx + 1 }) }}
                </h4>
                <span
                  class="question-card__type-chip"
                  :data-type="question.question_type"
                >{{ typeLabel(question.question_type) }}</span>
                <button
                  class="question-card__chevron"
                  :aria-expanded="!collapsedQuestions.has(qIdx)"
                  :aria-controls="`q-body-${qIdx}`"
                  :aria-label="collapsedQuestions.has(qIdx) ? t('quizEdit.expand') : t('quizEdit.collapse')"
                  @click.stop="toggleCollapse(qIdx)"
                >
                  <i
                    :class="collapsedQuestions.has(qIdx) ? 'fas fa-chevron-down' : 'fas fa-chevron-up'"
                    aria-hidden="true"
                  ></i>
                </button>
                <button
                  class="question-card__remove"
                  :aria-label="t('quizEdit.removeQuestion', { n: qIdx + 1 })"
                  @click.stop="removeQuestion(qIdx)"
                >
                  <i class="fas fa-trash" aria-hidden="true"></i>
                </button>
              </header>

              <div
                v-show="!collapsedQuestions.has(qIdx)"
                :id="`q-body-${qIdx}`"
                class="question-card__body"
              >
                <div class="form-group">
                  <label :for="`q-${qIdx}-text`">{{ t('quizEdit.questionText') }}</label>
                  <textarea
                    :id="`q-${qIdx}-text`"
                    v-model="question.question_text"
                    rows="2"
                    class="form-control"
                    :placeholder="t('quizEdit.questionTextPlaceholder')"
                  ></textarea>
                </div>

                <div class="form-group form-group--inline">
                  <label :for="`q-${qIdx}-type`">{{ t('quizEdit.questionType') }}</label>
                  <select
                    :id="`q-${qIdx}-type`"
                    :value="question.question_type"
                    class="form-control"
                    @change="onTypeChange(qIdx, ($event.target as HTMLSelectElement).value)"
                  >
                    <option value="multiple_choice">{{ t('quizEdit.typeMcq') }}</option>
                    <option value="multi_answer">{{ t('quizEdit.typeMulti') }}</option>
                    <option v-if="!isSurvey" value="true_false">{{ t('quizEdit.typeTf') }}</option>
                    <option value="free_text">{{ t('quizEdit.typeFree') }}</option>
                  </select>
                </div>

                <fieldset
                  v-if="question.question_type === 'multiple_choice' || question.question_type === 'multi_answer'"
                  class="options-fieldset"
                >
                  <legend>{{ t('quizEdit.options') }}</legend>
                  <ul class="options-list" role="list">
                    <li
                      v-for="(_opt, oIdx) in question.options"
                      :key="`q-${qIdx}-o-${oIdx}`"
                      class="option-row"
                      :class="{ 'option-row--correct': !isSurvey && isCorrect(question, oIdx), 'ocf-option-row--survey': isSurvey }"
                    >
                      <label v-if="!isSurvey" class="option-row__correct">
                        <input
                          v-if="question.question_type === 'multiple_choice'"
                          type="radio"
                          :name="`q-${qIdx}-correct`"
                          :checked="isCorrect(question, oIdx)"
                          :aria-label="t('quizEdit.markCorrect', { n: oIdx + 1 })"
                          @change="setCorrectSingle(qIdx, oIdx)"
                        />
                        <input
                          v-else
                          type="checkbox"
                          :checked="isCorrect(question, oIdx)"
                          :aria-label="t('quizEdit.markCorrect', { n: oIdx + 1 })"
                          @change="toggleCorrectMulti(qIdx, oIdx)"
                        />
                        <span class="option-row__correct-mark" aria-hidden="true">
                          <i class="fas fa-check"></i>
                        </span>
                      </label>
                      <input
                        v-model="question.options[oIdx]"
                        type="text"
                        class="option-row__input"
                        :placeholder="t('quizEdit.optionPlaceholder', { n: oIdx + 1 })"
                        :aria-label="t('quizEdit.optionLabel', { n: oIdx + 1 })"
                      />
                      <button
                        class="option-row__remove"
                        :disabled="question.options.length <= 2"
                        :aria-label="t('quizEdit.removeOption', { n: oIdx + 1 })"
                        @click="removeOption(qIdx, oIdx)"
                      >
                        <i class="fas fa-times" aria-hidden="true"></i>
                      </button>
                    </li>
                  </ul>
                  <button class="add-option-btn" @click="addOption(qIdx)">
                    <span aria-hidden="true">+</span>
                    {{ t('quizEdit.addOption') }}
                  </button>
                  <p v-if="questionError(question)" class="field-error" role="alert">
                    <i class="fas fa-exclamation-circle" aria-hidden="true"></i>
                    {{ t(`quizEdit.${questionError(question)}`) }}
                  </p>
                </fieldset>

                <fieldset v-else-if="question.question_type === 'true_false' && !isSurvey" class="tf-fieldset">
                  <legend>{{ t('quizEdit.correctAnswer') }}</legend>
                  <div
                    class="tf-options"
                    role="radiogroup"
                    :aria-label="t('quizEdit.correctAnswer')"
                  >
                    <label
                      class="tf-option"
                      :class="{ 'tf-option--selected': question.correct_answer === 'true' }"
                    >
                      <input
                        type="radio"
                        :name="`q-${qIdx}-tf`"
                        value="true"
                        v-model="question.correct_answer"
                      />
                      <span><i class="fas fa-check" aria-hidden="true"></i> {{ t('quizEdit.true') }}</span>
                    </label>
                    <label
                      class="tf-option"
                      :class="{ 'tf-option--selected': question.correct_answer === 'false' }"
                    >
                      <input
                        type="radio"
                        :name="`q-${qIdx}-tf`"
                        value="false"
                        v-model="question.correct_answer"
                      />
                      <span><i class="fas fa-times" aria-hidden="true"></i> {{ t('quizEdit.false') }}</span>
                    </label>
                  </div>
                </fieldset>

                <div v-else-if="!isSurvey" class="form-group">
                  <label :for="`q-${qIdx}-correct`">{{ t('quizEdit.expectedAnswer') }}</label>
                  <input
                    :id="`q-${qIdx}-correct`"
                    v-model="question.correct_answer"
                    type="text"
                    class="form-control"
                    :placeholder="t('quizEdit.expectedAnswerPlaceholder')"
                  />
                  <p class="form-hint">{{ t('quizEdit.freeTextHint') }}</p>
                </div>

                <details v-if="!isSurvey" class="advanced-section">
                  <summary>
                    <i class="fas fa-sliders-h" aria-hidden="true"></i>
                    {{ t('quizEdit.advanced') }}
                  </summary>
                  <div class="advanced-section__body">
                    <div class="form-group">
                      <label :for="`q-${qIdx}-points`">{{ t('quizEdit.points') }}</label>
                      <input
                        :id="`q-${qIdx}-points`"
                        v-model.number="question.points"
                        type="number"
                        min="0"
                        class="form-control"
                      />
                    </div>
                    <div class="form-group">
                      <label :for="`q-${qIdx}-explanation`">{{ t('quizEdit.explanation') }}</label>
                      <textarea
                        :id="`q-${qIdx}-explanation`"
                        v-model="question.explanation"
                        rows="2"
                        class="form-control"
                        :placeholder="t('quizEdit.explanationPlaceholder')"
                      ></textarea>
                      <p class="form-hint">{{ t('quizEdit.explanationHint') }}</p>
                    </div>
                  </div>
                </details>
              </div>
            </li>
          </ul>

          <button
            v-if="formData.questions.length > 0"
            class="add-question-btn add-question-btn--inline"
            @click="addQuestion"
          >
            <span class="add-question-btn__plus" aria-hidden="true">+</span>
            <span>{{ t('quizEdit.addQuestion') }}</span>
          </button>
        </div>
      </div>

      <!-- Flag section (only for flag type). Whether a step carries a flag is
           derived from step_type by ocf-core, so the form never sends has_flag. -->
      <div v-if="resolvedStepType === 'flag'" class="flag-section">
        <div class="form-group">
          <label for="step-flag-path">{{ t('stepEdit.flagPath') }}</label>
          <input
            id="step-flag-path"
            v-model="formData.flag_path"
            type="text"
            class="form-control"
            :placeholder="t('stepEdit.flagPathPlaceholder')"
          />
        </div>

        <div class="form-group">
          <label for="step-flag-level">{{ t('stepEdit.flagLevel') }}</label>
          <input
            id="step-flag-level"
            v-model.number="formData.flag_level"
            type="number"
            class="form-control"
            min="0"
          />
        </div>
      </div>
      </fieldset>
    </div>

    <!-- Left-aligned: the app's floating feedback button owns the bottom-right corner. -->
    <footer v-if="!readonly" class="ocf-step-footer">
      <button
        type="button"
        class="btn btn-primary"
        data-testid="step-edit-save"
        :disabled="isSaving || (!isNew && !isDirty) || (!isTranslating && hasInvalidQuestion)"
        @click="isTranslating ? handleSaveTranslation() : handleSave()"
      >
        <i v-if="isSaving" class="fas fa-spinner fa-spin" aria-hidden="true"></i>
        {{ isTranslating ? t('stepEdit.saveTranslation') : t('stepEdit.save') }}
      </button>
      <button
        type="button"
        class="btn btn-secondary"
        data-testid="step-edit-revert"
        :disabled="(!isNew && !isDirty) || isSaving"
        @click="isNew ? emit('delete') : resetForm()"
      >
        {{ isNew ? t('stepEdit.discardDraft') : t('stepEdit.revert') }}
      </button>
      <p v-if="errorMessage" class="ocf-step-error" role="alert">
        <i class="fas fa-exclamation-circle" aria-hidden="true"></i> {{ errorMessage }}
      </p>
    </footer>

  <!-- Confirm dialog for destructive type change -->
  <BaseModal
    :visible="!!pendingTypeChange"
    :title="t('quizEdit.confirmTypeChangeTitle')"
    size="small"
    :show-default-footer="true"
    :confirm-text="t('quizEdit.confirmTypeChangeConfirm')"
    :cancel-text="t('quizEdit.cancel')"
    @close="pendingTypeChange = null"
    @confirm="commitTypeChange"
  >
    <p>{{ t('quizEdit.confirmTypeChangeBody', { from: pendingTypeFromLabel, to: pendingTypeToLabel }) }}</p>
  </BaseModal>

  <!-- Switching language rebuilds the form from the other language's text, so
       anything typed and not saved would go with it. -->
  <BaseModal
    :visible="!!pendingLocaleChange"
    :title="t('stepEdit.confirmLocaleChangeTitle')"
    size="small"
    :show-default-footer="true"
    :confirm-text="t('stepEdit.confirmLocaleChangeConfirm')"
    :cancel-text="t('stepEdit.cancel')"
    @close="pendingLocaleChange = null"
    @confirm="commitLocaleChange"
  >
    <p>{{ t('stepEdit.confirmLocaleChangeBody') }}</p>
  </BaseModal>
  </section>
</template>

<script setup lang="ts">
import { ref, watch, computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import BaseModal from '../Modals/BaseModal.vue'
import TabStrip from '../Common/TabStrip.vue'
import DropdownMenu from '../Common/DropdownMenu.vue'
import VerifyScriptTester from './VerifyScriptTester.vue'
import TranslationPane from './TranslationPane.vue'
import { useTranslations } from '../../composables/useTranslations'
import { languageName } from '../../composables/useScenarioLexicon'
import { BANNER_EFFECTS } from '../../utils/scenarioAiPrompt'
import StepLearnerPreview from './StepLearnerPreview.vue'
import { isPartialScoringMode, type QuizScoringMode } from '../../services/domain/scenario'
import { TYPE_ICONS, resolveStepType, type StepType } from '../../utils/scenarioOutline'
import { VERIFY_TEMPLATES, insertSnippet, templateLocale, type VerifyTemplate } from '../../utils/verifyTemplates'
import StepMachinePicker from '../LabNetwork/StepMachinePicker.vue'
import { followRenames, mainMachine } from '../../utils/labNetwork'
import type { LabMachine } from '../../types/labNetwork'

const { t, locale: i18nLocale } = useTranslations({
  en: {
    stepEdit: {
      title: 'Title',
      titlePlaceholder: 'Enter step title...',
      textContent: 'Text Content',
      textContentPlaceholder: 'Enter the step instructions...',
      sectionHint: 'To type a section\'s commands on one machine, name the machine in code in its title:',
      sectionExample: '### On `{machine}`',
      hintContent: 'Hint Content',
      hintContentPlaceholder: 'Enter hints for the learner...',
      verifyScript: 'Verify Script',
      verifyRunsOn: 'This check runs on {machine} only, the machine the step runs on.',
      verifyScriptPlaceholder: '#!/bin/bash\n# Script to verify step completion...',
      insertTemplate: 'Insert a template',
      backgroundScript: 'Background Script',
      backgroundScriptPlaceholder: '#!/bin/bash\n# Make sure this step can be played, even on a rebuilt machine.\n# Create what\'s missing; never overwrite the learner\'s work.\nmkdir -p /srv/app\n[ -f /srv/app/app.conf ] {\'|\'}{\'|\'} echo "port=8080" > /srv/app/app.conf',
      backgroundScriptGuidance: 'Runs before the step starts, and again, in order, if the learner\'s machine is rebuilt. Create what\'s missing, never overwrite what exists — running it twice must be harmless.',
      backgroundScriptEarlierStep: 'Does this step rely on something the learner did in an earlier step? Recreate it here if it\'s missing.',
      foregroundScript: 'Foreground Script',
      foregroundScriptPlaceholder: '#!/bin/bash\n# Script to run in the foreground...',
      flagPath: 'Flag Path',
      flagPathPlaceholder: '/tmp/flag.txt',
      flagLevel: 'Flag Level',
      save: 'Save',
      cancel: 'Cancel',
      tabContent: 'Instructions',
      tabHints: 'Hints',
      tabVerify: 'Verification',
      tabBackground: 'Setup',
      tabForeground: 'Demonstration',
      tabEffects: 'Effects',
      effectsTiming: 'Effects are drawn when the learner reaches the step: the intro on arrival, the outro once the step is validated. Editing a step during a running session changes nothing on screen — start a fresh run to see it.',
      introEffect: 'Intro effect',
      introEffectHint: 'Played in the terminal when the learner arrives on this step.',
      outroEffect: 'Outro effect',
      outroEffectHint: 'Played once the learner completes this step.',
      effectNone: 'None',
      introText: 'Intro text',
      introTextPlaceholder: 'Level 3 — the machine is lying to you',
      outroText: 'Outro text',
      outroTextPlaceholder: 'Flag captured',
      tabQuestions: 'Questions',
      saveTranslation: 'Save translation',
      testFromStep: 'Test from this step',
      testFromStepSaveFirst: 'Save your changes first: the preview uses the saved step',
      editingIn: 'Editing in',
      originalTag: 'original',
      alsoOfferedIn: 'This lab is also offered in',
      confirmLocaleChangeTitle: 'Switch language?',
      confirmLocaleChangeBody: 'This translation has changes that have not been saved. Switching language will discard them.',
      confirmLocaleChangeConfirm: 'Discard and switch',
      sharedTitle: 'Shared by every language',
      sharedBody: 'Scripts check the same thing in every language, because they name objects from the lab\'s Vocabulary rather than rooms. Translate those names in the lab\'s Vocabulary tab; the script itself is edited on the original.',
      tabsLabel: 'Step editor sections',
      editorLabel: 'Step editor',
      copyTab: 'Copy',
      copied: 'Copied',
      moreActions: 'More step actions',
      duplicate: 'Duplicate',
      delete: 'Delete',
      markdown: 'Markdown',
      revert: 'Undo changes',
      discardDraft: 'Discard',
      // Step type labels
      typeTerminal: 'Terminal',
      typeFlag: 'Flag',
      typeInfo: 'Info',
      typeQuiz: 'Quiz',
      typeSurvey: 'Survey'
    },
    quizEdit: {
      questions: 'Questions',
      questionsCount: '{n} question(s)',
      noQuestions: 'No questions yet — add one to get started.',
      addQuestion: 'Add question',
      addFirstQuestion: 'Add your first question',
      untitledQuestion: 'Question {n}',
      expand: 'Expand',
      collapse: 'Collapse',
      removeQuestion: 'Remove question {n}',
      dragToReorder: 'Drag to reorder question {n}',
      questionText: 'Question',
      questionTextPlaceholder: 'What does -v do?',
      questionType: 'Type',
      typeMcq: 'Multiple choice',
      typeMulti: 'Multi-answer',
      typeTf: 'True / False',
      typeFree: 'Free text',
      options: 'Options',
      optionLabel: 'Option {n}',
      optionPlaceholder: 'Option {n}',
      markCorrect: 'Mark option {n} as correct',
      addOption: 'Add option',
      removeOption: 'Remove option {n}',
      correctAnswer: 'Correct answer',
      expectedAnswer: 'Expected answer',
      expectedAnswerPlaceholder: 'Enter the expected answer',
      freeTextHint: 'Compared as exact match (case-insensitive).',
      true: 'True',
      false: 'False',
      errorMinOptions: 'A question needs at least 2 options.',
      errorNoCorrect: 'Mark at least one correct option.',
      advanced: 'Advanced',
      points: 'Points',
      explanation: 'Explanation',
      explanationPlaceholder: 'Shown to the learner after they answer…',
      explanationHint: 'Helps learners learn from wrong answers.',
      confirmTypeChangeTitle: 'Change question type?',
      confirmTypeChangeBody: 'Switching from {from} to {to} will discard your current options. This cannot be undone.',
      confirmTypeChangeConfirm: 'Yes, change type',
      cancel: 'Cancel',
      showImmediateFeedback: 'Show feedback after submission',
      showImmediateFeedbackHint: 'Off (default) = exam mode: learners only see that their answers were recorded; you see the grades in the results. On = learning mode: learners see their score, the correct answers and the explanations.',
      scoringMode: 'Scoring',
      scoringAllOrNothing: 'All or nothing',
      scoringPartial: 'Partial credit',
      scoringPartialQuestionFloor: 'Partial credit, no question below 0',
      wrongPenalty: 'Penalty per wrong answer ticked',
      scoringAllOrNothingHint: 'A question scores its points only when the answer is exactly right.',
      scoringPartialHint: 'Each correct statement ticked earns its share of the points; each wrong statement ticked takes away penalty × that share. An unanswered question scores 0. A question can score below 0, the quiz total never does.',
      scoringPartialQuestionFloorHint: 'Like partial credit, but a question never scores below 0: wrong statements ticked only cancel that question\'s own points, so a guess cannot pull the grade down.'
    }
  },
  fr: {
    stepEdit: {
      title: 'Titre',
      titlePlaceholder: 'Saisir le titre de l’étape...',
      textContent: 'Contenu texte',
      textContentPlaceholder: 'Saisir les instructions de l’étape...',
      sectionHint: 'Pour écrire les commandes d\'une partie sur une machine, nommez la machine en code dans le titre\u00a0:',
      sectionExample: '### Sur `{machine}`',
      hintContent: 'Contenu de l’indice',
      hintContentPlaceholder: 'Saisir les indices pour l’apprenant...',
      verifyScript: 'Script de vérification',
      verifyRunsOn: 'Cette vérification s\'exécute sur {machine} seulement, la machine de l\'étape.',
      verifyScriptPlaceholder: '#!/bin/bash\n# Script pour vérifier la complétion de l’étape...',
      insertTemplate: 'Insérer un modèle',
      backgroundScript: 'Script d’arrière-plan',
      backgroundScriptPlaceholder: '#!/bin/bash\n# L\'étape doit rester jouable, même sur une machine reconstruite.\n# Créer ce qui manque, sans jamais écraser le travail de l\'apprenant.\nmkdir -p /srv/app\n[ -f /srv/app/app.conf ] {\'|\'}{\'|\'} echo "port=8080" > /srv/app/app.conf',
      backgroundScriptGuidance: "S'exécute avant le début de l'étape, puis de nouveau, dans l'ordre, si la machine de l'apprenant est reconstruite. Créez ce qui manque sans jamais écraser l'existant — le lancer deux fois ne doit rien casser.",
      backgroundScriptEarlierStep: "Cette étape s'appuie sur ce que l'apprenant a fait à une étape précédente ? Recréez-le ici s'il manque.",
      foregroundScript: 'Script de premier plan',
      foregroundScriptPlaceholder: '#!/bin/bash\n# Script à exécuter en premier plan...',
      flagPath: 'Chemin du drapeau',
      flagPathPlaceholder: '/tmp/flag.txt',
      flagLevel: 'Niveau du drapeau',
      save: 'Enregistrer',
      cancel: 'Annuler',
      tabContent: 'Consigne',
      tabHints: 'Indices',
      tabVerify: 'Vérification',
      tabBackground: 'Préparation',
      tabForeground: 'Démonstration',
      tabEffects: 'Effets',
      effectsTiming: "Les effets s'affichent au passage de l'apprenant : l'intro à l'arrivée sur l'étape, l'outro une fois l'étape validée. Modifier une étape pendant une session en cours ne change rien à l'écran — lancez une nouvelle partie pour le voir.",
      introEffect: "Effet d'intro",
      introEffectHint: "Joué dans le terminal quand l'apprenant arrive sur cette étape.",
      outroEffect: 'Effet de fin',
      outroEffectHint: "Joué une fois que l'apprenant a terminé cette étape.",
      effectNone: 'Aucun',
      introText: "Texte d'intro",
      introTextPlaceholder: 'Niveau 3 — la machine vous ment',
      outroText: 'Texte de fin',
      outroTextPlaceholder: 'Drapeau capturé',
      tabQuestions: 'Questions',
      saveTranslation: 'Enregistrer la traduction',
      testFromStep: 'Tester depuis cette étape',
      testFromStepSaveFirst: "Enregistrez d'abord vos modifications : la prévisualisation utilise l'étape enregistrée",
      editingIn: 'Édition en',
      originalTag: 'original',
      alsoOfferedIn: 'Ce lab est aussi proposé en',
      confirmLocaleChangeTitle: 'Changer de langue ?',
      confirmLocaleChangeBody: "Cette traduction contient des modifications non enregistrées. Changer de langue les abandonnera.",
      confirmLocaleChangeConfirm: 'Abandonner et changer',
      sharedTitle: 'Partagé par toutes les langues',
      sharedBody: "Les scripts vérifient la même chose dans toutes les langues, car ils nomment les objets depuis le Vocabulaire du lab plutôt que des pièces. Traduisez ces noms dans l'onglet Vocabulaire ; le script lui-même se modifie sur l'original.",
      tabsLabel: 'Sections de l’éditeur d’étape',
      editorLabel: 'Éditeur d’étape',
      copyTab: 'Copier',
      copied: 'Copié',
      moreActions: 'Autres actions sur l’étape',
      duplicate: 'Dupliquer',
      delete: 'Supprimer',
      markdown: 'Markdown',
      revert: 'Annuler les modifications',
      discardDraft: 'Abandonner',
      // Step type labels
      typeTerminal: 'Terminal',
      typeFlag: 'Drapeau',
      typeInfo: 'Information',
      typeQuiz: 'Quiz',
      typeSurvey: 'Questionnaire'
    },
    quizEdit: {
      questions: 'Questions',
      questionsCount: '{n} question(s)',
      noQuestions: 'Aucune question pour le moment.',
      addQuestion: 'Ajouter une question',
      addFirstQuestion: 'Ajouter une première question',
      untitledQuestion: 'Question {n}',
      expand: 'Déplier',
      collapse: 'Replier',
      removeQuestion: 'Supprimer la question {n}',
      dragToReorder: 'Glisser pour réordonner la question {n}',
      questionText: 'Question',
      questionTextPlaceholder: 'Que fait l’option -v ?',
      questionType: 'Type',
      typeMcq: 'Choix unique',
      typeMulti: 'Choix multiples',
      typeTf: 'Vrai / Faux',
      typeFree: 'Texte libre',
      options: 'Options',
      optionLabel: 'Option {n}',
      optionPlaceholder: 'Option {n}',
      markCorrect: 'Marquer l’option {n} comme correcte',
      addOption: 'Ajouter une option',
      removeOption: 'Supprimer l’option {n}',
      correctAnswer: 'Bonne réponse',
      expectedAnswer: 'Réponse attendue',
      expectedAnswerPlaceholder: 'Saisir la réponse attendue',
      freeTextHint: 'Comparé en correspondance exacte (insensible à la casse).',
      true: 'Vrai',
      false: 'Faux',
      errorMinOptions: 'Une question doit avoir au moins 2 options.',
      errorNoCorrect: 'Marquez au moins une option correcte.',
      advanced: 'Avancé',
      points: 'Points',
      explanation: 'Explication',
      explanationPlaceholder: 'Affiché à l’apprenant après sa réponse…',
      explanationHint: 'Aide les apprenants à apprendre de leurs erreurs.',
      confirmTypeChangeTitle: 'Changer le type de question ?',
      confirmTypeChangeBody: 'Passer de {from} à {to} effacera les options actuelles. Cette action est irréversible.',
      confirmTypeChangeConfirm: 'Oui, changer le type',
      cancel: 'Annuler',
      showImmediateFeedback: 'Afficher le retour après soumission',
      showImmediateFeedbackHint: 'Désactivé (défaut) = mode examen : les apprenants voient seulement que leurs réponses sont enregistrées ; vous consultez les notes dans les résultats. Activé = mode apprentissage : les apprenants voient leur score, les bonnes réponses et les explications.',
      scoringMode: 'Notation',
      scoringAllOrNothing: 'Tout ou rien',
      scoringPartial: 'Points partiels',
      scoringPartialQuestionFloor: 'Points partiels, aucune question sous 0',
      wrongPenalty: 'Pénalité par mauvaise réponse cochée',
      scoringAllOrNothingHint: 'Une question rapporte ses points seulement si la réponse est entièrement juste.',
      scoringPartialHint: 'Chaque affirmation juste cochée rapporte sa part des points ; chaque affirmation fausse cochée retire pénalité × cette part. Une question sans réponse vaut 0. Une question peut descendre sous 0, la note totale jamais.',
      scoringPartialQuestionFloorHint: 'Comme les points partiels, mais une question ne descend jamais sous 0 : les affirmations fausses cochées n\'annulent que les points de cette question, une réponse au hasard ne fait donc pas baisser la note.'
    }
  }
})

interface Props {
  stepData?: any
  isNew?: boolean
  isSaving?: boolean
  errorMessage?: string
  /**
   * The language being edited. Empty, or equal to defaultLocale, means the
   * editor is authoring the scenario itself and behaves exactly as before.
   */
  locale?: string
  defaultLocale?: string
  /** The existing translation for `locale`, when one has been written. */
  translation?: any
  /** This step's standing in `locale`, as the backend reported it. */
  stepState?: string
  localeLabel?: string
  defaultLocaleLabel?: string
  /** Every language this scenario is offered in, the default included. */
  locales?: string[]
  /** Offer to preview the scenario from this step (the editor launches it). */
  canTestFromStep?: boolean
  /**
   * Whether this step comes first. The editor reads it from its list:
   * `order` is missing on a new step.
   */
  isFirstStep?: boolean
  /** Shown, not edited: a scenario the user may read but not change. */
  readonly?: boolean
  /** The Effects tab, behind the scenario_step_effects flag (the page reads it). */
  showEffects?: boolean
  /** The scenario being edited: "Test this check" runs on its preview. */
  scenarioId?: string
  /** A preview the page started for "Test this check", without leaving the editor. */
  startedCheckPreviewId?: string | null
  /** The lab's machines, when its network is edited: a step then names one. */
  machines?: LabMachine[]
}

const SCORING_HINTS: Record<QuizScoringMode, string> = {
  all_or_nothing: 'quizEdit.scoringAllOrNothingHint',
  partial: 'quizEdit.scoringPartialHint',
  partial_question_floor: 'quizEdit.scoringPartialQuestionFloorHint',
}

const props = withDefaults(defineProps<Props>(), {
  stepData: undefined,
  isNew: false,
  isSaving: false,
  errorMessage: '',
  locale: '',
  defaultLocale: '',
  translation: undefined,
  stepState: '',
  localeLabel: '',
  defaultLocaleLabel: '',
  locales: () => [],
  canTestFromStep: false,
  isFirstStep: false,
  readonly: false,
  showEffects: false,
  scenarioId: '',
  startedCheckPreviewId: null,
  machines: () => []
})

const machineChoice = computed(() => props.machines.length > 1)
// The machine the step's scripts run on, by name: '' is the main one.
const stepMachineName = computed(() => formData.value.machine || mainMachine(props.machines)?.name || '')

const emit = defineEmits<{
  (e: 'save', data: any): void
  (e: 'update:dirty', dirty: boolean): void
  (e: 'duplicate'): void
  (e: 'delete'): void
  (e: 'save-translation', data: any): void
  (e: 'update:locale', locale: string): void
  (e: 'test-from-step', order: number): void
  (e: 'start-check-preview', fromStepOrder: number | null): void
}>()

/**
 * Whether this modal is translating rather than authoring.
 *
 * Translating is a different job from writing the scenario, and the two write
 * to different places: authoring edits the step, translating edits that step's
 * text in one language. Keeping them apart is what lets the authoring path stay
 * exactly as it was.
 */
const isTranslating = computed(
  () => !!props.locale && props.locale !== props.defaultLocale
)

/**
 * Whether the translation on screen has been changed since it was loaded.
 *
 * Switching language rebuilds the form from the new language's translation, so
 * unsaved work would vanish without this. Losing typing to a dropdown is the
 * kind of thing people stop trusting an editor over.
 */
const translationIsDirty = computed(() => {
  if (!isTranslating.value) return false
  const loaded = props.translation || {}
  return (['title', 'text_content', 'hint_content', 'intro_text', 'outro_text'] as const)
    .some(field => (translationData.value[field] || '') !== (loaded[field] || ''))
})

/**
 * Whether the step form differs from the step as it was opened. "Test from
 * this step" previews the saved step and leaves the editor, so it waits for
 * the edits to be saved rather than testing without them and losing them.
 */
const savedFormSnapshot = ref('')
const stepIsDirty = computed(() => JSON.stringify(formData.value) !== savedFormSnapshot.value)

const pendingLocaleChange = ref<string | null>(null)

// ---- Verify script templates ----

const verifyScriptRef = ref<HTMLTextAreaElement | null>(null)
const uiLocale = computed(() => templateLocale(i18nLocale.value))

/**
 * Inserts a check at the caret, its learner message in the scenario's own
 * language, and selects the first value the author has to fill in.
 */
async function insertVerifyTemplate(tpl: VerifyTemplate) {
  const textarea = verifyScriptRef.value
  const { text, selection } = insertSnippet(
    formData.value.verify_script || '',
    textarea?.selectionStart ?? 0,
    tpl.script(templateLocale(props.defaultLocale))
  )
  formData.value.verify_script = text
  await nextTick()
  textarea?.focus()
  textarea?.setSelectionRange(selection.start, selection.end)
}

function requestLocale(locale: string) {
  if (locale === props.locale) return
  if (translationIsDirty.value) {
    pendingLocaleChange.value = locale
    return
  }
  emit('update:locale', locale)
}

function commitLocaleChange() {
  if (pendingLocaleChange.value) emit('update:locale', pendingLocaleChange.value)
  pendingLocaleChange.value = null
}

/** The languages this step could be translated into, default excluded. */
const otherLocales = computed(() => props.locales.filter(l => l !== props.defaultLocale))

/** The fields a translator writes. Scripts are absent on purpose. */
const translationData = ref<Record<string, string>>({
  title: '',
  text_content: '',
  hint_content: '',
  intro_text: '',
  outro_text: ''
})

const activeTab = ref('content')

/**
 * Tabs whose content belongs to every language at once.
 *
 * Scripts are shared logic and questions have no translated form yet, so a
 * translator must not be shown a field there — an editable box is a promise
 * that editing it will change something.
 */
const isSharedTab = computed(
  () => ['verify', 'background', 'foreground', 'questions'].includes(activeTab.value)
)

const resolvedStepType = computed(() => resolveStepType(props.stepData))

const stepTypeLabel = computed(() => {
  const labels: Record<StepType, string> = {
    terminal: t('stepEdit.typeTerminal'),
    flag: t('stepEdit.typeFlag'),
    info: t('stepEdit.typeInfo'),
    quiz: t('stepEdit.typeQuiz'),
    survey: t('stepEdit.typeSurvey')
  }
  return labels[resolvedStepType.value]
})

// A survey reuses the quiz authoring UI minus everything about grading.
const isSurvey = computed(() => resolvedStepType.value === 'survey')

// Tabs vary by step type
const allTabs = computed(() => [
  { key: 'content', label: t('stepEdit.tabContent') },
  { key: 'hints', label: t('stepEdit.tabHints') },
  { key: 'questions', label: t('stepEdit.tabQuestions') },
  { key: 'verify', label: t('stepEdit.tabVerify') },
  { key: 'background', label: t('stepEdit.tabBackground') },
  { key: 'foreground', label: t('stepEdit.tabForeground') },
  { key: 'effects', label: t('stepEdit.tabEffects') }
])

const visibleTabs = computed(() => {
  // Effects are offered on every step type: the banner is drawn in the
  // terminal, which the learner is looking at whatever the step asks of them.
  const tabMap: Record<StepType, string[]> = {
    terminal: ['content', 'hints', 'verify', 'background', 'foreground', 'effects'],
    flag: ['content', 'hints', 'background', 'effects'],
    info: ['content', 'effects'],
    quiz: ['content', 'hints', 'questions', 'effects'],
    survey: ['content', 'questions', 'effects']
  }
  const allowed = tabMap[resolvedStepType.value]
  return allTabs.value.filter(tab => allowed.includes(tab.key) && (tab.key !== 'effects' || props.showEffects))
})

// A tab that disappears (the flag turned off) gives way to the instructions.
watch(() => visibleTabs.value.map(tab => tab.key), keys => {
  if (!keys.includes(activeTab.value)) activeTab.value = 'content'
})

type StoredCorrectAnswer = number | number[] | string
type QuestionType = 'multiple_choice' | 'multi_answer' | 'true_false' | 'free_text'

interface QuestionData {
  id?: string
  question_text: string
  question_type: QuestionType
  options: string[]
  correct_answer: StoredCorrectAnswer
  explanation: string
  points: number
}


// Mirrors the 500-char cap on the backend DTO so a trainer hits the field
// limit while typing instead of a 400 on save.
const EFFECT_TEXT_MAX = 500

interface StepFormData {
  title: string
  order: number
  text_content: string
  hint_content: string
  verify_script: string
  background_script: string
  foreground_script: string
  flag_path: string
  flag_level: number
  show_immediate_feedback: boolean
  quiz_scoring_mode: QuizScoringMode
  quiz_wrong_penalty: number
  intro_effect: string
  intro_text: string
  outro_effect: string
  outro_text: string
  questions: QuestionData[]
  /** The lab machine the step's scripts run on; '' is the main machine. */
  machine?: string
}

const formData = ref<StepFormData>({
  title: '',
  order: 0,
  text_content: '',
  hint_content: '',
  verify_script: '',
  background_script: '',
  foreground_script: '',
  flag_path: '',
  flag_level: 0,
  show_immediate_feedback: false,
  quiz_scoring_mode: 'all_or_nothing',
  quiz_wrong_penalty: 1,
  intro_effect: '',
  intro_text: '',
  outro_effect: '',
  outro_text: '',
  questions: []
})

const collapsedQuestions = ref(new Set<number>())
const pendingTypeChange = ref<{ qIdx: number; from: QuestionType; to: QuestionType } | null>(null)

// Native HTML5 drag-and-drop for question reordering. Same primitive as
// the step outline (no extra dependency). The `order` field is recomputed
// from the array index by scenarioStepService.syncQuestions on save.
const dragSourceIdx = ref<number | null>(null)
const dragOverIdx = ref<number | null>(null)

function handleQuestionDragStart(e: DragEvent, idx: number) {
  if (!e.dataTransfer) return
  dragSourceIdx.value = idx
  e.dataTransfer.effectAllowed = 'move'
  e.dataTransfer.setData('text/x-quiz-question-idx', String(idx))
}

function handleQuestionDragOver(e: DragEvent, idx: number) {
  if (dragSourceIdx.value === null) return
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
  dragOverIdx.value = idx
}

function handleQuestionDrop(_e: DragEvent, targetIdx: number) {
  const src = dragSourceIdx.value
  dragSourceIdx.value = null
  dragOverIdx.value = null
  if (src === null || src === targetIdx) return
  const arr = formData.value.questions as QuestionData[]
  const [moved] = arr.splice(src, 1)
  arr.splice(targetIdx, 0, moved)
  // Indices shifted — clear collapse state to avoid hiding wrong cards.
  collapsedQuestions.value = new Set()
}

function handleQuestionDragEnd() {
  dragSourceIdx.value = null
  dragOverIdx.value = null
}

// Deserialize correct_answer from backend string format → in-memory typed value
const deserializeCorrectAnswer = (q: any): StoredCorrectAnswer => {
  const t_ = (q.question_type as QuestionType) || 'multiple_choice'
  const raw = q.correct_answer
  if (raw === undefined || raw === null || raw === '') return ''
  if (t_ === 'multiple_choice' && typeof raw === 'string') {
    const n = Number(raw)
    return Number.isNaN(n) ? '' : n
  }
  if (t_ === 'multi_answer' && typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'number') : []
    } catch {
      return []
    }
  }
  return raw
}

/**
 * Rebuilds the form from the step as saved — on opening another step, after a
 * save hands back fresh data, and when the author reverts their edits.
 */
function resetForm() {
  const existing = props.translation || {}
  translationData.value = {
    title: existing.title || '',
    text_content: existing.text_content || '',
    hint_content: existing.hint_content || '',
    intro_text: existing.intro_text || '',
    outro_text: existing.outro_text || ''
  }
  // Reset collapse state and pending type-change confirmation
  collapsedQuestions.value = new Set<number>()
  pendingTypeChange.value = null

  if (props.stepData) {
    formData.value = {
      title: props.stepData.title || '',
      // `??`, not `||`: scenario steps are 0-based, and `0 || 1` silently
      // rewrites the first step's order to 1 on every edit — which lands two
      // steps on the same order and leaves none on 0.
      order: props.stepData.order ?? 0,
      text_content: props.stepData.text_content || '',
      hint_content: props.stepData.hint_content || '',
      verify_script: props.stepData.verify_script || '',
      background_script: props.stepData.background_script || '',
      foreground_script: props.stepData.foreground_script || '',
      flag_path: props.stepData.flag_path || '',
      flag_level: props.stepData.flag_level || 0,
      show_immediate_feedback: props.stepData.show_immediate_feedback ?? false,
      // Empty (or unknown) on the backend means all_or_nothing.
      quiz_scoring_mode: Object.prototype.hasOwnProperty.call(SCORING_HINTS, props.stepData.quiz_scoring_mode ?? '') ? props.stepData.quiz_scoring_mode : 'all_or_nothing',
      quiz_wrong_penalty: props.stepData.quiz_wrong_penalty ?? 1,
      intro_effect: props.stepData.intro_effect || '',
      intro_text: props.stepData.intro_text || '',
      outro_effect: props.stepData.outro_effect || '',
      outro_text: props.stepData.outro_text || '',
      questions: (props.stepData.questions || []).map((q: any) => ({
        id: q.id,
        question_text: q.question_text || '',
        question_type: (q.question_type as QuestionType) || 'multiple_choice',
        options: Array.isArray(q.options) ? [...q.options] : [],
        correct_answer: deserializeCorrectAnswer(q),
        explanation: q.explanation || '',
        points: q.points || 1
      }))
    }
  } else {
    formData.value = {
      title: '',
      order: 0,
      text_content: '',
      hint_content: '',
      verify_script: '',
      background_script: '',
      foreground_script: '',
      flag_path: '',
      flag_level: 0,
      show_immediate_feedback: false,
      quiz_scoring_mode: 'all_or_nothing',
      quiz_wrong_penalty: 1,
      intro_effect: '',
      intro_text: '',
      outro_effect: '',
      outro_text: '',
      questions: []
    }
  }
  // Only a lab with several machines asks where the step runs: elsewhere the
  // form, and so the save, stay as they were.
  if (machineChoice.value) formData.value.machine = props.stepData?.machine || ''
  savedFormSnapshot.value = JSON.stringify(formData.value)
}

watch(() => [props.stepData, props.translation, props.locale], resetForm, { immediate: true })

// A machine renamed while its step is open: the form follows, saved and typed
// alike, so nothing is lost nor marked as changed.
watch(() => props.machines, (machines, before) => {
  const saved = JSON.parse(savedFormSnapshot.value)
  followRenames([formData.value, saved], before, machines)
  savedFormSnapshot.value = JSON.stringify(saved)
})

// Another step opens on its first tab; a save or a language switch on the same
// step keeps the author where they were.
watch(() => props.stepData?.key, () => { activeTab.value = 'content' })

const isDirty = computed(() => stepIsDirty.value || translationIsDirty.value)
watch(isDirty, dirty => emit('update:dirty', dirty), { immediate: true })

// Rendered with the learner's own pipeline, from whichever language is edited.
const previewTitle = computed(() => (isTranslating.value && translationData.value.title) || formData.value.title)
// The text the read-only copy button takes from the open tab.
const TAB_TEXT_FIELDS: Record<string, keyof StepFormData> = {
  content: 'text_content',
  hints: 'hint_content',
  verify: 'verify_script',
  background: 'background_script',
  foreground: 'foreground_script'
}
const copyableText = computed(() => {
  const field = TAB_TEXT_FIELDS[activeTab.value]
  return field ? (formData.value[field] as string) || '' : ''
})
const copied = ref(false)
watch(activeTab, () => { copied.value = false })

async function copyTabText() {
  try {
    await navigator.clipboard.writeText(copyableText.value)
    copied.value = true
  } catch {
    copied.value = false
  }
}

const previewText = computed(() =>
  (isTranslating.value ? translationData.value.text_content : formData.value.text_content) || ''
)

const showMoreMenu = ref(false)
const moreMenuRef = ref<HTMLElement | null>(null)

function closeMoreMenuOutside(event: MouseEvent) {
  if (moreMenuRef.value && !moreMenuRef.value.contains(event.target as Node)) showMoreMenu.value = false
}

onMounted(() => document.addEventListener('click', closeMoreMenuOutside))
onBeforeUnmount(() => document.removeEventListener('click', closeMoreMenuOutside))

// Quiz question helpers
const addQuestion = () => {
  formData.value.questions.push({
    question_text: '',
    question_type: 'multiple_choice',
    options: ['', ''],
    correct_answer: '',
    explanation: '',
    points: 1
  } as QuestionData)
}

const removeQuestion = (index: number) => {
  formData.value.questions.splice(index, 1)
  // Shift collapsed indices that were past the removed index
  const next = new Set<number>()
  collapsedQuestions.value.forEach((i) => {
    if (i < index) next.add(i)
    else if (i > index) next.add(i - 1)
  })
  collapsedQuestions.value = next
}

const addOption = (questionIndex: number) => {
  formData.value.questions[questionIndex].options.push('')
}

const removeOption = (questionIndex: number, optionIndex: number) => {
  const q = formData.value.questions[questionIndex] as QuestionData
  q.options.splice(optionIndex, 1)
  // Re-align correct answer references after option removal
  if (q.question_type === 'multiple_choice') {
    if (typeof q.correct_answer === 'number') {
      if (q.correct_answer === optionIndex) q.correct_answer = ''
      else if (q.correct_answer > optionIndex) q.correct_answer = q.correct_answer - 1
    }
  } else if (q.question_type === 'multi_answer') {
    if (Array.isArray(q.correct_answer)) {
      q.correct_answer = (q.correct_answer as number[])
        .filter((i) => i !== optionIndex)
        .map((i) => (i > optionIndex ? i - 1 : i))
    }
  }
}

const toggleCollapse = (idx: number) => {
  if (collapsedQuestions.value.has(idx)) collapsedQuestions.value.delete(idx)
  else collapsedQuestions.value.add(idx)
  // trigger reactivity for Set
  collapsedQuestions.value = new Set(collapsedQuestions.value)
}

const isCorrect = (q: QuestionData, oIdx: number): boolean => {
  // Number('') is 0: an unanswered question must not read as "option 1".
  if (q.question_type === 'multiple_choice') return hasAnyCorrect(q) && Number(q.correct_answer) === oIdx
  if (q.question_type === 'multi_answer') {
    const arr = Array.isArray(q.correct_answer) ? q.correct_answer : []
    return arr.includes(oIdx)
  }
  return false
}

const hasAnyCorrect = (q: QuestionData): boolean => {
  if (q.question_type === 'multiple_choice') {
    return q.correct_answer !== '' && q.correct_answer != null
  }
  if (q.question_type === 'multi_answer') {
    return Array.isArray(q.correct_answer) && q.correct_answer.length > 0
  }
  return true
}

// The one rule for a choice question being saveable: the template shows it
// as an inline error and the save button is gated on the same verdict.
const questionError = (q: QuestionData): 'errorMinOptions' | 'errorNoCorrect' | null => {
  if (q.question_type !== 'multiple_choice' && q.question_type !== 'multi_answer') return null
  if (q.options.length < 2) return 'errorMinOptions'
  if (isSurvey.value) return null
  if (!hasAnyCorrect(q)) return 'errorNoCorrect'
  return null
}

const hasInvalidQuestion = computed(() =>
  (formData.value.questions as QuestionData[]).some((q) => questionError(q) !== null)
)

const setCorrectSingle = (qIdx: number, oIdx: number) => {
  formData.value.questions[qIdx].correct_answer = oIdx
}

const toggleCorrectMulti = (qIdx: number, oIdx: number) => {
  const q = formData.value.questions[qIdx] as QuestionData
  if (!Array.isArray(q.correct_answer)) q.correct_answer = []
  const arr = q.correct_answer as number[]
  const i = arr.indexOf(oIdx)
  if (i >= 0) arr.splice(i, 1)
  else arr.push(oIdx)
}

const onTypeChange = (qIdx: number, newType: string) => {
  const q = formData.value.questions[qIdx] as QuestionData
  const oldType = q.question_type
  if (oldType === newType) return
  const wouldLoseData =
    (oldType === 'multiple_choice' || oldType === 'multi_answer') &&
    (newType === 'free_text' || newType === 'true_false') &&
    q.options.some((o: string) => o.trim().length > 0)
  if (wouldLoseData) {
    pendingTypeChange.value = { qIdx, from: oldType, to: newType as QuestionType }
    return
  }
  applyTypeChange(qIdx, newType as QuestionType)
}

const commitTypeChange = () => {
  if (!pendingTypeChange.value) return
  applyTypeChange(pendingTypeChange.value.qIdx, pendingTypeChange.value.to)
  pendingTypeChange.value = null
}

const applyTypeChange = (qIdx: number, newType: QuestionType) => {
  const q = formData.value.questions[qIdx] as QuestionData
  q.question_type = newType
  if (newType === 'multiple_choice' || newType === 'multi_answer') {
    if (!q.options || q.options.length < 2) q.options = ['', '']
    q.correct_answer = newType === 'multi_answer' ? [] : ''
  } else {
    q.options = []
    q.correct_answer = ''
  }
}

const typeLabel = (qt: string): string => {
  const labels: Record<string, string> = {
    multiple_choice: t('quizEdit.typeMcq'),
    multi_answer: t('quizEdit.typeMulti'),
    true_false: t('quizEdit.typeTf'),
    free_text: t('quizEdit.typeFree')
  }
  return labels[qt] || qt
}

const pendingTypeFromLabel = computed(() =>
  pendingTypeChange.value ? typeLabel(pendingTypeChange.value.from) : ''
)
const pendingTypeToLabel = computed(() =>
  pendingTypeChange.value ? typeLabel(pendingTypeChange.value.to) : ''
)

const handleSave = () => {
  const cleaned = {
    ...formData.value,
    // A cleared number input yields '' through v-model.number.
    quiz_wrong_penalty: typeof formData.value.quiz_wrong_penalty === 'number' ? formData.value.quiz_wrong_penalty : 1,
    questions: formData.value.questions.map((q) => {
      let ca: string
      if (isSurvey.value) {
        ca = ''
      } else if (q.question_type === 'multiple_choice') {
        ca = q.correct_answer === '' || q.correct_answer == null ? '' : String(q.correct_answer)
      } else if (q.question_type === 'multi_answer') {
        ca = JSON.stringify(Array.isArray(q.correct_answer) ? q.correct_answer : [])
      } else {
        ca = String(q.correct_answer ?? '')
      }
      return { ...q, correct_answer: ca }
    })
  }
  emit('save', cleaned)
}

/**
 * Save the translation only.
 *
 * A blank field is sent as a blank: clearing a translation is how a translator
 * says "not done after all", and the reader then falls back to the original
 * rather than showing an empty step.
 */
const handleSaveTranslation = () => {
  emit('save-translation', { ...translationData.value })
}
</script>

<style scoped>
.ocf-step-tabs {
  display: flex;
  align-items: flex-end;
  gap: var(--spacing-sm);
}

.ocf-step-tabs > :first-child {
  flex: 1;
}

/* A fieldset only to disable at once; it draws nothing of its own. */
.ocf-step-fields {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: none;
}

/* Read only, the content still reads as content, not as a greyed-out form. */
.ocf-step-fields:disabled .form-control {
  opacity: 1;
  color: var(--color-text-primary);
  background: var(--color-bg-secondary);
  cursor: default;
}

/* An empty field read only is empty, not an invitation to type an example. */
.ocf-step-fields:disabled .form-control::placeholder {
  color: transparent;
}

.ocf-step-editor {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
}

.ocf-step-header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-md) var(--spacing-lg) 0;
}

.ocf-step-header-icon {
  width: 2rem;
  height: 2rem;
  border-radius: var(--border-radius-md);
}


.ocf-step-title-input {
  flex: 1;
  min-width: 0;
  padding: var(--spacing-xs) var(--spacing-sm);
  border: 1px solid transparent;
  border-radius: var(--border-radius-sm);
  background: transparent;
  color: var(--color-text-primary);
  font-size: var(--font-size-xl);
  font-weight: var(--font-weight-semibold);
}

.ocf-step-title-input:hover:not([readonly]),
.ocf-step-title-input:focus {
  border-color: var(--color-border);
  background: var(--color-background);
  outline: none;
}

.ocf-step-title-input:focus-visible {
  border-color: var(--color-primary);
}

.ocf-step-type-chip {
  padding: 0.15rem 0.6rem;
  border-radius: var(--border-radius-full);
  background: var(--color-bg-tertiary);
  color: var(--color-text-secondary);
  font-size: var(--font-size-xs);
  white-space: nowrap;
}

.ocf-btn-ghost {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-xs);
  padding: var(--spacing-xs) var(--spacing-sm);
  border: 1px solid transparent;
  border-radius: var(--border-radius-sm);
  background: none;
  color: var(--color-text-primary);
  font-size: var(--font-size-sm);
  white-space: nowrap;
  cursor: pointer;
}

.ocf-btn-ghost:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.ocf-btn-ghost:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ocf-btn-ghost:focus-visible,
.ocf-step-more-menu button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.ocf-step-more {
  position: relative;
}

.ocf-step-more-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: var(--z-index-dropdown);
  display: flex;
  flex-direction: column;
  min-width: 11rem;
  padding: var(--spacing-xs);
  border: 1px solid var(--color-border);
  border-radius: var(--border-radius-md);
  background: var(--color-surface);
  box-shadow: var(--shadow-dropdown);
}

.ocf-step-more-menu button {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm);
  border: none;
  border-radius: var(--border-radius-sm);
  background: none;
  color: var(--color-text-primary);
  text-align: left;
  cursor: pointer;
}

.ocf-step-more-menu button:hover {
  background: var(--color-surface-hover);
}

.ocf-step-more-menu button.is-danger {
  color: var(--color-danger);
}

/* The instructions take the height left under the tabs: the Markdown grows to
   the footer and the preview scrolls on its own. */
.tab-content:has(.ocf-content-panel) {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.tab-panel.ocf-content-panel {
  flex: 1;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: minmax(0, 1fr);
  gap: var(--spacing-lg);
  min-height: 24rem;
}

.ocf-content-source {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  min-width: 0;
}

.ocf-pane-label {
  margin: 0;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-normal);
  color: var(--color-text-muted);
}

.form-control.ocf-markdown-source {
  flex: 1;
  width: 100%;
  max-width: none;
  min-height: 22rem;
  resize: none;
  font-family: var(--font-family-monospace);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.ocf-content-preview {
  min-width: 0;
  overflow-y: auto;
  padding-left: var(--spacing-lg);
  border-left: 1px solid var(--color-border-light);
  color: var(--color-text-primary);
  line-height: var(--line-height-relaxed);
}

.ocf-step-footer {
  position: sticky;
  bottom: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-lg);
  border-top: 1px solid var(--color-border-light);
  background: var(--color-background);
}

.ocf-step-error {
  margin: 0;
  color: var(--color-danger);
  font-size: var(--font-size-sm);
}

/* Stacked on a narrow screen: the Markdown over the learner's view of it. */
@media (max-width: 1100px) {
  .tab-panel.ocf-content-panel {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto;
  }

  .ocf-content-preview {
    padding-left: 0;
    padding-top: var(--spacing-md);
    border-left: none;
    border-top: 1px solid var(--color-border-light);
  }
}

/* In a lab's step column the learner's view comes first, as a run shows it,
   and the title gets its own row, its type and actions on the row under it. */
@container step-column (max-width: 720px) {
  .ocf-step-header {
    flex-wrap: wrap;
  }

  /* Every tab in view, on two rows if need be, rather than scrolled sideways. */
  .ocf-step-tabs :deep(.tab-strip) {
    flex-wrap: wrap;
  }

  .ocf-step-title-input {
    flex-basis: calc(100% - 2rem - var(--spacing-sm));
  }

  .tab-panel.ocf-content-panel {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto;
  }

  .ocf-content-preview {
    order: -1;
    padding-left: 0;
    padding-bottom: var(--spacing-md);
    border-left: none;
    border-bottom: 1px solid var(--color-border-light);
  }
}

.ocf-step-locale {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0.75rem 0 0.25rem;
}

.ocf-step-locale-label {
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.ocf-step-locale-btn {
  padding: 0.2rem 0.65rem;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: var(--color-background);
  color: var(--color-text-secondary);
  font-size: 0.85rem;
  cursor: pointer;
}

.ocf-step-locale-btn.active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: #fff;
}

.ocf-step-locale-btn:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.ocf-step-locale-origin {
  opacity: 0.7;
  font-size: 0.75rem;
  margin-left: 0.25rem;
}

.ocf-translate-hint {
  margin: 0.35rem 0 0;
  font-size: 0.85rem;
  color: var(--color-text-muted);
}

.ocf-translate-link {
  background: none;
  border: none;
  padding: 0 0.2rem;
  color: var(--color-primary);
  text-decoration: underline;
  cursor: pointer;
  font-size: 0.85rem;
}

.ocf-shared-notice {
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  padding: 1rem 1.1rem;
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-warning);
  border-radius: 4px;
  background: var(--color-background-secondary);
  margin-bottom: 1rem;
}

.ocf-shared-notice i {
  color: var(--color-warning);
  margin-top: 0.15rem;
}

.ocf-shared-notice strong {
  color: var(--color-text-primary);
}

.ocf-shared-notice p {
  margin: 0.25rem 0 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary);
}

.step-edit-form {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0 var(--spacing-lg) var(--spacing-lg);
}




/* Tab strip styles live in TabStrip.vue */

.tab-content {
  min-height: 300px;
}

.tab-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  /* Override forms-common.css margin-bottom — we use flex gap instead */
  margin-bottom: 0;
}

.form-group label {
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--color-text-primary);
  /* forms-common.css sets display:block + margin-bottom — neutralize for flex layout */
  margin-bottom: 0;
}

.form-group--inline {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 0.75rem;
}

.form-control {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: 4px;
  background: var(--color-background);
  color: var(--color-text-primary);
  font-size: 0.875rem;
  font-family: inherit;
  transition: border-color 0.2s;
}

.form-control:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: var(--shadow-focus-primary);
}

.form-control:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.form-control::placeholder {
  color: var(--color-text-secondary);
  opacity: 0.6;
}

.form-hint {
  margin: 0;
  font-size: 0.75rem;
  color: var(--color-text-secondary);
  font-style: italic;
}

.textarea-full {
  resize: vertical;
  min-height: 80px;
  width: 100%;
}

.ocf-script-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
}

.script-textarea {
  font-family: monospace;
  font-size: 0.85rem;
  line-height: 1.4;
  tab-size: 2;
}

.flag-section {
  padding-top: 1rem;
  border-top: 1px solid var(--color-border);
}

/* === Questions tab (quiz authoring) === */

.questions-tab {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.questions-tab__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--spacing-md);
  padding-bottom: var(--spacing-md);
  border-bottom: 1px solid var(--color-border-light);
}

.questions-tab__title {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-sm);
}

.questions-tab__title h3 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

.questions-tab__count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.5rem;
  padding: 0.1rem 0.5rem;
  border-radius: 999px;
  background: var(--scenario-node-quiz-bg);
  color: var(--scenario-node-quiz);
  font-size: 0.7rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.questions-tab__actions {
  display: flex;
  gap: var(--spacing-xs);
  flex-shrink: 0;
}

/* Quiz-wide settings (e.g. immediate-feedback toggle) */
.quiz-settings {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--scenario-node-quiz-bg);
  border: 1px solid var(--scenario-node-quiz);
  border-radius: var(--border-radius-md);
}

.quiz-toggle {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-text-primary);
  cursor: pointer;
}

.quiz-toggle input[type="checkbox"] {
  margin: 0;
  width: 1rem;
  height: 1rem;
  accent-color: var(--scenario-node-quiz);
  cursor: pointer;
}

.quiz-settings .form-hint {
  margin: 0;
}

.ocf-quiz-scoring {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-md);
  margin-top: var(--spacing-sm);
}

.ocf-quiz-scoring .form-group {
  flex: 1 1 12rem;
  margin: 0;
}

.questions-tab__empty {
  text-align: center;
  padding: calc(var(--spacing-xl) * 1.5) var(--spacing-lg);
  border: 2px dashed var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-surface);
}

.questions-tab__empty-text {
  margin: 0 0 var(--spacing-md);
  color: var(--color-text-secondary);
  font-size: 0.9rem;
}

.questions-tab__list {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  margin: 0;
  padding: 0;
  list-style: none;
}

.question-card {
  position: relative;
  background: var(--color-surface);
  border: 1px solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  overflow: hidden;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.question-card:hover {
  border-color: var(--color-border);
}

.question-card:focus-within {
  border-color: var(--scenario-node-quiz);
  box-shadow: var(--shadow-focus-primary, 0 0 0 3px var(--scenario-node-quiz-bg));
}

/* Drag and drop feedback */
.question-card.is-dragging {
  opacity: 0.4;
  cursor: grabbing;
}

.question-card.is-drop-target {
  border-top: 3px solid var(--scenario-node-quiz);
}

.question-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: var(--scenario-node-quiz);
  opacity: 0.18;
  transition: opacity 0.2s;
}

.question-card:focus-within::before {
  opacity: 1;
}

.question-card__header {
  display: grid;
  grid-template-columns: auto auto 1fr auto auto auto;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-md);
  cursor: pointer;
  user-select: none;
  border-bottom: 1px solid var(--color-border-light);
}

.is-collapsed .question-card__header {
  border-bottom-color: transparent;
}

.question-card__handle {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 0;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: grab;
  opacity: 0.4;
  transition: opacity 0.15s;
}

.question-card:hover .question-card__handle,
.question-card__handle:focus-visible {
  opacity: 1;
}

.question-card__number {
  font-size: 1.5rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--scenario-node-quiz);
  line-height: 1;
  letter-spacing: -0.03em;
  min-width: 1.5rem;
  text-align: right;
}

.question-card__title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.question-card__type-chip {
  display: inline-flex;
  align-items: center;
  padding: 0.18rem 0.6rem;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background: var(--color-surface-variant);
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.question-card__type-chip[data-type="multiple_choice"],
.question-card__type-chip[data-type="multi_answer"] {
  background: var(--scenario-node-quiz-bg);
  color: var(--scenario-node-quiz);
}

.question-card__chevron,
.question-card__remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border: 0;
  border-radius: var(--border-radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.question-card__chevron:hover,
.question-card__remove:hover {
  background: var(--color-surface-hover);
  color: var(--color-text-primary);
}

.question-card__remove:hover {
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.question-card__body {
  padding: var(--spacing-md);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.options-fieldset,
.tf-fieldset {
  border: 0;
  margin: 0;
  padding: 0;
}

.options-fieldset legend,
.tf-fieldset legend {
  padding: 0 0 var(--spacing-xs);
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-text-secondary);
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  margin: 0 0 var(--spacing-sm);
  padding: 0;
  list-style: none;
}

.option-row {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 0.45rem 0.6rem 0.45rem calc(0.6rem - 3px);
  border-radius: var(--border-radius-sm);
  border: 1px solid transparent;
  border-left: 3px solid transparent;
  background: var(--color-background);
  transition: background 0.15s, border-color 0.15s;
}

/* Survey options carry no correct mark: no first column. */
.ocf-option-row--survey {
  grid-template-columns: 1fr auto;
}

.option-row:focus-within {
  border-color: var(--color-border);
  background: var(--color-surface);
}

/*
  The filled radio/checkbox is the primary state indicator. We add only
  a quiet left-edge accent on the correct row for scannability, not a
  full row wash — two strong signals for the same state read as noise.
*/
.option-row--correct {
  border-left-color: var(--scenario-node-quiz);
}

.option-row__correct {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  position: relative;
  padding: 0.2rem;
}

/* The input is invisible but stays the hit target: it covers the whole
   label so a click on the check-mark, by a person or by a browser
   automation targeting the input, lands on the control itself. */
.option-row__correct input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  z-index: 1;
}

.option-row__correct-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.4rem;
  height: 1.4rem;
  border: 1.5px solid var(--color-border);
  border-radius: 50%;
  background: var(--color-surface);
  color: transparent;
  font-size: 0.7rem;
  transition: all 0.15s;
}

.option-row__correct input[type="checkbox"] ~ .option-row__correct-mark {
  border-radius: var(--border-radius-sm);
}

.option-row__correct input:checked ~ .option-row__correct-mark {
  background: var(--scenario-node-quiz);
  border-color: var(--scenario-node-quiz);
  color: var(--color-surface);
}

.option-row__correct input:focus-visible ~ .option-row__correct-mark {
  box-shadow: 0 0 0 3px var(--scenario-node-quiz-bg);
}

.option-row__input {
  border: 0;
  padding: 0.3rem 0;
  background: transparent;
  font-size: 0.9rem;
  color: var(--color-text-primary);
  outline: none;
  font-family: inherit;
}

.option-row__input::placeholder {
  color: var(--color-text-secondary);
  font-style: italic;
}

.option-row__remove {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border: 0;
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  border-radius: var(--border-radius-sm);
  opacity: 0;
  transition: opacity 0.15s, color 0.15s, background 0.15s;
}

.option-row:hover .option-row__remove,
.option-row:focus-within .option-row__remove {
  opacity: 0.7;
}

.option-row__remove:hover:not(:disabled) {
  opacity: 1;
  color: var(--color-danger);
  background: var(--color-danger-bg);
}

.option-row__remove:disabled {
  cursor: not-allowed;
  opacity: 0.25 !important;
}

.add-option-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.4rem 0.75rem;
  border: 1px dashed var(--color-border);
  border-radius: var(--border-radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.15s;
}

.add-option-btn:hover {
  border-color: var(--scenario-node-quiz);
  color: var(--scenario-node-quiz);
  background: var(--scenario-node-quiz-bg);
}

.tf-options {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--spacing-sm);
}

.tf-option {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: var(--spacing-md);
  border: 2px solid var(--color-border);
  border-radius: var(--border-radius-md);
  cursor: pointer;
  font-weight: 600;
  color: var(--color-text-primary);
  background: var(--color-surface);
  transition: all 0.15s;
  user-select: none;
}

.tf-option:hover {
  background: var(--color-surface-hover);
}

.tf-option input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.tf-option--selected {
  border-color: var(--scenario-node-quiz);
  background: var(--scenario-node-quiz-bg);
  color: var(--scenario-node-quiz);
}

.tf-option:focus-within {
  box-shadow: 0 0 0 3px var(--scenario-node-quiz-bg);
}

.advanced-section {
  border-top: 1px dashed var(--color-border-light);
  padding-top: var(--spacing-md);
}

.advanced-section summary {
  cursor: pointer;
  font-size: 0.8rem;
  color: var(--color-text-secondary);
  font-weight: 500;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  list-style: none;
  user-select: none;
}

.advanced-section summary::-webkit-details-marker {
  display: none;
}

.advanced-section summary::before {
  content: '\25B8';
  font-size: 0.7rem;
  transition: transform 0.15s;
}

.advanced-section[open] summary::before {
  transform: rotate(90deg);
}

.advanced-section__body {
  display: grid;
  grid-template-columns: 1fr 2fr;
  gap: var(--spacing-md);
  padding-top: var(--spacing-sm);
}

@media (max-width: 600px) {
  .advanced-section__body {
    grid-template-columns: 1fr;
  }
}

.field-error {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  margin: var(--spacing-xs) 0 0;
  padding: 0.35rem 0.6rem;
  border-radius: var(--border-radius-sm);
  background: var(--color-danger-bg);
  color: var(--color-danger);
  font-size: 0.75rem;
  font-weight: 500;
}

.add-question-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-sm);
  align-self: flex-start;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1.5px dashed var(--scenario-node-quiz);
  border-radius: var(--border-radius-md);
  background: transparent;
  color: var(--scenario-node-quiz);
  font-weight: 600;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.15s;
}

.add-question-btn:hover {
  background: var(--scenario-node-quiz-bg);
  border-style: solid;
}

.add-question-btn--inline {
  margin-top: var(--spacing-xs);
}

.add-question-btn__plus {
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1;
}

/* === Buttons === */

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

.btn:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-primary {
  background-color: var(--color-primary);
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
}


.btn-secondary {
  background-color: var(--color-secondary);
  color: white;
}

.btn-secondary:hover:not(:disabled) {
  background-color: var(--color-secondary-hover);
}

/* Effects tab: the timing caveat is the first thing a trainer needs, because
   a step edited mid-session looks broken otherwise. */
.ocf-effects-note {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  margin: 0 0 var(--spacing-lg);
  padding: var(--spacing-sm) var(--spacing-md);
  border-left: 3px solid var(--color-info);
  background: var(--color-bg-secondary);
  border-radius: var(--border-radius-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.ocf-effects-note i {
  margin-top: 0.15em;
  color: var(--color-info);
  flex-shrink: 0;
}

/* Same callout under the setup script field; the form-group gap spaces it. */
.ocf-setup-reminder {
  margin: 0;
}
</style>
