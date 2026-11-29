<template>
  <div class="quiz-step">
    <!-- Question entry view (shown until we have a result) -->
    <template v-if="!result && currentQuestion">
      <!-- The board's quiz card: a sunken header, the question as a fieldset,
           the buttons in a footer band. -->
      <form class="ocf-quiz-card" data-testid="quiz-card" @submit.prevent>
        <div class="ocf-quiz-card-header">
          <span class="ocf-quiz-tile" aria-hidden="true"><CircleHelp :size="18" /></span>
          <span class="ocf-quiz-card-title">{{ step.title }}</span>
          <span class="quiz-position">
            {{ t('scenarioPanel.quizPosition', { n: quizCurrentIndex + 1, total: quizQuestions.length }) }}
          </span>
        </div>

        <div class="ocf-quiz-card-body">
          <p v-if="isPartialScoring && !isSurvey" class="ocf-quiz-rule" data-testid="quiz-scoring-rule">
            <Info :size="16" aria-hidden="true" />
            {{ scoringRule }}
          </p>

          <!-- Fixed set of fixed-size buttons that wrap: state changes restyle
               them, never add or remove one, so nothing below moves. -->
          <nav v-if="quizQuestions.length > 1" class="ocf-quiz-navigator" :aria-label="t('scenarioPanel.questionNavigator')">
            <button
              v-for="(q, idx) in quizQuestions"
              :key="q.id"
              type="button"
              class="ocf-quiz-nav-item"
              data-testid="quiz-nav-item"
              :class="{
                'ocf-quiz-nav-item--current': idx === quizCurrentIndex,
                'ocf-quiz-nav-item--answered': isAnswered(q)
              }"
              :aria-current="idx === quizCurrentIndex ? 'step' : undefined"
              :aria-label="t(isAnswered(q) ? 'scenarioPanel.goToAnswered' : 'scenarioPanel.goToUnanswered', { n: idx + 1 })"
              @click="quizCurrentIndex = idx"
            >
              {{ idx + 1 }}
            </button>
          </nav>

          <fieldset class="quiz-question">
            <legend :id="questionTextId" class="quiz-question-text" v-html="renderInlineMarkdown(currentQuestion.question_text)"></legend>

            <!-- Multiple choice -->
            <div v-if="currentQuestion.question_type === 'multiple_choice'" class="quiz-options">
              <label
                v-for="(opt, idx) in parsedOptions"
                :key="idx"
                class="quiz-option"
                data-testid="quiz-option"
                :class="{ 'quiz-option--checked': quizAnswers[currentQuestion.id] === String(idx) }"
              >
                <input
                  type="radio"
                  :name="`q-${currentQuestion.id}`"
                  :value="String(idx)"
                  v-model="quizAnswers[currentQuestion.id]"
                />
                <span v-html="renderInlineMarkdown(opt)"></span>
              </label>
            </div>

            <!-- Multi-answer -->
            <div v-else-if="currentQuestion.question_type === 'multi_answer'" class="quiz-options">
              <label
                v-for="(opt, idx) in parsedOptions"
                :key="idx"
                class="quiz-option"
                data-testid="quiz-option"
                :class="{ 'quiz-option--checked': isMultiAnswerChecked(currentQuestion.id, idx) }"
              >
                <input
                  type="checkbox"
                  :checked="isMultiAnswerChecked(currentQuestion.id, idx)"
                  @change="toggleMultiAnswer(currentQuestion.id, idx)"
                />
                <span v-html="renderInlineMarkdown(opt)"></span>
              </label>
            </div>

            <!-- True/False -->
            <div v-else-if="currentQuestion.question_type === 'true_false'" class="quiz-options quiz-tf">
              <label
                class="quiz-option"
                data-testid="quiz-option"
                :class="{ 'quiz-option--checked': quizAnswers[currentQuestion.id] === 'true' }"
              >
                <input
                  type="radio"
                  :name="`q-${currentQuestion.id}`"
                  value="true"
                  v-model="quizAnswers[currentQuestion.id]"
                />
                <span>{{ t('scenarioPanel.true') }}</span>
              </label>
              <label
                class="quiz-option"
                data-testid="quiz-option"
                :class="{ 'quiz-option--checked': quizAnswers[currentQuestion.id] === 'false' }"
              >
                <input
                  type="radio"
                  :name="`q-${currentQuestion.id}`"
                  value="false"
                  v-model="quizAnswers[currentQuestion.id]"
                />
                <span>{{ t('scenarioPanel.false') }}</span>
              </label>
            </div>

            <!-- Free text: a survey asks for an opinion, so room for a few lines. -->
            <div v-else class="quiz-free">
              <textarea
                v-if="isSurvey"
                rows="4"
                class="quiz-free-input"
                data-testid="survey-free-textarea"
                :aria-labelledby="questionTextId"
                v-model="quizAnswers[currentQuestion.id]"
                :placeholder="t('scenarioPanel.freeAnswerPlaceholder')"
              ></textarea>
              <input
                v-else
                type="text"
                class="quiz-free-input"
                data-testid="quiz-free-input"
                :aria-labelledby="questionTextId"
                v-model="quizAnswers[currentQuestion.id]"
                :placeholder="t('scenarioPanel.freeAnswerPlaceholder')"
              />
            </div>
          </fieldset>
        </div>

        <!-- Every button always rendered (disabled at the bounds) so the
             band never reflows while the learner moves around. A one-question
             quiz has nowhere to move: Submit alone. -->
        <div class="quiz-nav">
          <template v-if="quizQuestions.length > 1">
            <button
              type="button"
              class="ocf-quiz-btn"
              data-testid="quiz-previous"
              :disabled="quizCurrentIndex === 0"
              @click="quizCurrentIndex--"
            >
              <ArrowLeft :size="16" aria-hidden="true" />
              {{ t('scenarioPanel.previous') }}
            </button>
            <!-- One blue button at a time: Next while questions are still
                 unanswered, then Submit once every one has an answer. -->
            <button
              type="button"
              class="ocf-quiz-btn quiz-next"
              :class="{ 'ocf-quiz-btn--primary': !allAnswered }"
              :data-primary="!allAnswered"
              data-testid="quiz-next"
              :disabled="quizCurrentIndex >= quizQuestions.length - 1"
              @click="quizCurrentIndex++"
            >
              {{ t('scenarioPanel.next') }}
              <ArrowRight :size="16" aria-hidden="true" />
            </button>
          </template>
          <button
            type="button"
            class="ocf-quiz-btn quiz-submit"
            :class="{ 'ocf-quiz-btn--primary': allAnswered || quizQuestions.length === 1 }"
            :data-primary="allAnswered || quizQuestions.length === 1"
            data-testid="quiz-validate"
            :disabled="isSubmitting || !isActive"
            @click="isSurvey ? confirmSubmit() : (showConfirm = true)"
          >
            <component :is="isSubmitting ? Loader2 : (isSurvey ? Send : CircleCheck)" :size="18" :class="{ 'ocf-spin': isSubmitting }" aria-hidden="true" />
            {{ isSubmitting ? t('scenarioPanel.submitting') : (isSurvey ? t('scenarioPanel.sendSurvey') : t('scenarioPanel.submitQuiz')) }}
          </button>
        </div>
      </form>

      <!-- Teleported: the side panel is a containing block for position:fixed,
           which clipped the modal to the panel. -->
      <Teleport to="body">
        <BaseModal
          :visible="showConfirm"
          :title="isExam ? t('scenarioPanel.confirmTitleExam') : t('scenarioPanel.confirmTitle')"
          size="small"
          @close="showConfirm = false"
        >
          <div class="ocf-quiz-confirm" data-testid="quiz-confirm">
            <p v-if="unansweredIndexes.length === 0">{{ t('scenarioPanel.confirmAllAnswered') }}</p>
            <template v-else>
              <p data-testid="quiz-confirm-unanswered">
                {{ t('scenarioPanel.confirmUnanswered', { n: unansweredIndexes.length, total: quizQuestions.length }) }}
              </p>
              <div class="ocf-quiz-confirm-list">
                <button
                  v-for="idx in unansweredIndexes"
                  :key="idx"
                  type="button"
                  class="ocf-quiz-nav-item"
                  data-testid="quiz-confirm-goto"
                  :aria-label="t('scenarioPanel.goToUnanswered', { n: idx + 1 })"
                  @click="goBackTo(idx)"
                >
                  {{ idx + 1 }}
                </button>
              </div>
            </template>
            <p
              class="ocf-quiz-confirm-warning"
              :class="{ 'ocf-quiz-confirm-warning--exam': isExam }"
              data-testid="quiz-confirm-warning"
            >
              <TriangleAlert :size="16" aria-hidden="true" />
              {{ isExam ? t('scenarioPanel.confirmFinalExam') : t('scenarioPanel.confirmFinal') }}
            </p>
          </div>
          <template #footer>
            <button type="button" class="btn btn-secondary" @click="showConfirm = false">
              {{ t('scenarioPanel.keepAnswering') }}
            </button>
            <button
              type="button"
              class="btn btn-primary"
              data-testid="quiz-confirm-submit"
              :disabled="isSubmitting"
              @click="confirmSubmit"
            >
              <Check :size="16" aria-hidden="true" />
              {{ isExam ? t('scenarioPanel.confirmSubmitExam') : t('scenarioPanel.confirmSubmit') }}
            </button>
          </template>
        </BaseModal>
      </Teleport>
    </template>

    <!-- Quiz results -->
    <div v-else-if="result" class="quiz-results">
      <!-- A survey is never graded: thanks, and the run moves on. -->
      <p v-if="isSurvey" class="ocf-quiz-recorded" data-testid="survey-recorded" role="status">
        <CircleCheck :size="16" aria-hidden="true" />
        {{ t('scenarioPanel.surveyRecorded') }}
      </p>
      <h4
        v-else-if="result.score !== undefined && result.score !== null && pointsTotal"
        class="quiz-results-score"
        data-testid="quiz-results-score"
      >
        {{ t('scenarioPanel.quizPointsScore', {
          score: Math.round(result.score * 100),
          earned: pointsTotal.earned,
          max: pointsTotal.max
        }) }}
      </h4>
      <h4
        v-else-if="result.score !== undefined && result.score !== null"
        class="quiz-results-score"
        data-testid="quiz-results-score"
      >
        {{ t('scenarioPanel.quizScore', {
          score: Math.round(result.score * 100),
          correct: result.correct_count ?? 0,
          total: result.total
        }) }}
      </h4>
      <p v-else class="ocf-quiz-recorded" data-testid="quiz-recorded" role="status">
        <CircleCheck :size="16" aria-hidden="true" />
        {{ t('scenarioPanel.answersRecorded') }}
      </p>

      <ul v-if="!isSurvey && result.per_question_results?.length" class="quiz-breakdown">
        <li
          v-for="r in result.per_question_results"
          :key="r.question_id"
          class="quiz-breakdown-item"
          data-testid="quiz-breakdown-item"
          :class="r.option_points ? undefined : { 'is-correct': r.correct, 'is-incorrect': !r.correct }"
        >
          <div class="qb-line">
            <span v-if="r.option_points" class="qb-points" data-testid="quiz-breakdown-points">
              {{ t('scenarioPanel.pointsOf', { earned: r.earned_points ?? 0, max: r.max_points ?? 0 }) }}
            </span>
            <component :is="r.correct ? CircleCheck : CircleX" v-else :size="16" aria-hidden="true" />
            <span class="qb-text" v-html="renderInlineMarkdown(findQuestionText(r.question_id))"></span>
          </div>
          <OptionPointsRanking
            v-if="r.option_points"
            :options="optionsOf(r.question_id)"
            :option-points="r.option_points"
            :chosen="submittedAnswer(r.question_id)"
            :chosen-label="t('scenarioPanel.yourChoice')"
          />
          <template v-else>
            <div class="qb-yours" data-testid="quiz-breakdown-yours">
              <strong>{{ t('scenarioPanel.yourAnswerWas') }}</strong>
              <span v-if="submittedAnswer(r.question_id)" v-html="answerHtml(r.question_id, submittedAnswer(r.question_id))"></span>
              <template v-else>{{ t('scenarioPanel.noAnswer') }}</template>
            </div>
            <div v-if="!r.correct && r.correct_answer" class="qb-correct">
              <strong>{{ t('scenarioPanel.correctAnswerWas') }}</strong>
              <span v-html="answerHtml(r.question_id, r.correct_answer)"></span>
            </div>
          </template>
          <div v-if="r.explanation" class="qb-explanation">{{ r.explanation }}</div>
        </li>
      </ul>

      <!--
        The learner moves on by hand whenever there is a breakdown to read:
        learning mode, or a teacher preview of an exam (the backend sends the
        breakdown there). A learner's exam run gets no breakdown; the parent
        then advances on its own. Same predicate on both sides:
        quizResultAwaitsReview.
      -->
      <div v-if="awaitsReview && !replay" class="quiz-results-actions">
        <button v-if="step.show_immediate_feedback" class="btn-secondary" @click="onTryAgain">
          <RotateCw :size="16" aria-hidden="true" />
          {{ t('scenarioPanel.tryQuizAgain') }}
        </button>
        <button
          v-if="result.waiting_at_gate || (result.next_step !== undefined && result.next_step !== null)"
          class="verify-btn"
          data-testid="quiz-advance"
          @click="$emit('advance')"
        >
          {{ t('scenarioPanel.nextStepBtn') }}
          <ArrowRight :size="16" aria-hidden="true" />
        </button>
        <button
          v-else
          class="verify-btn"
          data-testid="quiz-finish"
          @click="$emit('finish')"
        >
          <Flag :size="16" aria-hidden="true" />
          {{ audience === 'public' ? t('scenarioPanel.finishLab') : t('scenarioPanel.finishScenario') }}
        </button>
      </div>
    </div>

    <div v-if="submitError" class="verify-result failed" role="status" aria-live="polite">
      <div class="verify-result-header">
        <CircleX :size="16" aria-hidden="true" />
        <span>{{ submitError }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import BaseModal from '../Modals/BaseModal.vue'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleHelp, CircleX, Flag, Info, Loader2, RotateCw, Send, TriangleAlert } from 'lucide-vue-next'
import { quizResultAwaitsReview, isPartialScoringMode } from '../../services/domain/scenario'
import { optionPointsTotal } from '../../utils/scenarioDisplay'
import { renderInlineMarkdown } from '../../utils/killercodaMarkdown'
import OptionPointsRanking from './OptionPointsRanking.vue'
import type { ScenarioAudience } from './scenarioAudience'
import type {
  CurrentStepResponse,
  CurrentStepQuestion,
  SubmitQuizResponse
} from '../../services/domain/scenario'

const props = withDefaults(defineProps<{
  step: CurrentStepResponse
  scenarioSessionId: string
  isActive: boolean
  isSubmitting: boolean
  result?: SubmitQuizResponse | null
  submitError?: string
  // A submitted quiz revisited: the correction alone, without the buttons
  // that move the run on.
  replay?: boolean
  audience?: ScenarioAudience
}>(), {
  result: null,
  submitError: '',
  replay: false,
  audience: 'class'
})

const emit = defineEmits<{
  submit: [payload: Record<string, string>]
  advance: []
  finish: []
  retry: []
}>()

const { t } = useTranslations({
  en: {
    scenarioPanel: {
      quizPosition: 'Question {n} of {total}',
      submitQuiz: 'Submit my answers',
      sendSurvey: 'Send',
      surveyRecorded: 'Thank you, your answers have been sent.',
      questionNavigator: 'Questions',
      goToAnswered: 'Question {n}, answered',
      goToUnanswered: 'Question {n}, not answered',
      partialScoringRule: 'Wrong answers you tick cost points.',
      partialQuestionFloorRule: 'Wrong answers you tick cost points, but a question never scores below 0.',
      confirmTitle: 'Submit your answers?',
      confirmAllAnswered: 'You have answered every question.',
      confirmUnanswered: '{n} of {total} questions have no answer and will score 0:',
      confirmFinal: 'Once submitted, your answers can no longer be changed.',
      keepAnswering: 'Keep answering',
      confirmSubmit: 'Submit',
      confirmTitleExam: 'Submit your answers for good?',
      confirmFinalExam: "This is final: you won't be able to change your answers or take this quiz again.",
      confirmSubmitExam: 'Submit for good',
      answersRecorded: 'Your answers have been recorded.',
      tryQuizAgain: 'Try the quiz again',
      nextStepBtn: 'Next step',
      finishScenario: 'Finish scenario',
      finishLab: 'Finish the lab',
      quizScore: 'Score: {score}% ({correct}/{total} correct)',
      quizPointsScore: 'Score: {score}% ({earned}/{max} points)',
      pointsOf: '{earned}/{max} pts',
      yourChoice: 'your choice',
      quizSubmitError: 'Failed to submit your answers. Please try again.',
      correctAnswerWas: 'Correct answer:',
      yourAnswerWas: 'Your answer:',
      noAnswer: 'no answer',
      freeAnswerPlaceholder: 'Type your answer...',
      true: 'True',
      false: 'False',
      previous: 'Previous',
      next: 'Next',
      submitting: 'Submitting...'
    }
  },
  fr: {
    scenarioPanel: {
      quizPosition: 'Question {n} sur {total}',
      submitQuiz: 'Valider mes réponses',
      sendSurvey: 'Envoyer',
      surveyRecorded: 'Merci, vos réponses ont été envoyées.',
      questionNavigator: 'Questions',
      goToAnswered: 'Question {n}, répondue',
      goToUnanswered: 'Question {n}, sans réponse',
      partialScoringRule: 'Les mauvaises réponses cochées sont pénalisées.',
      partialQuestionFloorRule: 'Les mauvaises réponses cochées sont pénalisées, mais une question ne descend jamais sous 0.',
      confirmTitle: 'Valider vos réponses ?',
      confirmAllAnswered: 'Vous avez répondu à toutes les questions.',
      confirmUnanswered: '{n} questions sur {total} restent sans réponse et vaudront 0 :',
      confirmFinal: 'Une fois validées, vos réponses ne pourront plus être modifiées.',
      keepAnswering: 'Continuer à répondre',
      confirmSubmit: 'Valider',
      confirmTitleExam: 'Valider définitivement vos réponses ?',
      confirmFinalExam: 'Cette validation est définitive : vous ne pourrez plus modifier vos réponses ni repasser ce QCM.',
      confirmSubmitExam: 'Valider définitivement',
      answersRecorded: 'Vos réponses ont été enregistrées.',
      tryQuizAgain: 'Refaire le quiz',
      nextStepBtn: 'Étape suivante',
      finishScenario: 'Terminer le scénario',
      finishLab: 'Terminer le lab',
      quizScore: 'Score : {score} % ({correct}/{total} bonnes réponses)',
      quizPointsScore: 'Score : {score} % ({earned}/{max} points)',
      pointsOf: '{earned}/{max} pts',
      yourChoice: 'votre choix',
      quizSubmitError: 'Échec de l\'envoi de vos réponses. Réessayez.',
      correctAnswerWas: 'Bonne réponse :',
      yourAnswerWas: 'Votre réponse :',
      noAnswer: 'sans réponse',
      freeAnswerPlaceholder: 'Saisissez votre réponse...',
      true: 'Vrai',
      false: 'Faux',
      previous: 'Précédent',
      next: 'Suivant',
      submitting: 'Envoi...'
    }
  }
})

// Quiz answer state
const quizCurrentIndex = ref(0)
const quizAnswers = ref<Record<string, string>>({})
const multiAnswerSelections = ref<Record<string, number[]>>({})

// Quiz computeds
const quizQuestions = computed<CurrentStepQuestion[]>(() => {
  const list = props.step?.questions
  return Array.isArray(list) ? list : []
})

const currentQuestion = computed(() => quizQuestions.value[quizCurrentIndex.value] || null)

// The free-text field's accessible name is its question.
const questionTextId = computed(() => currentQuestion.value ? `ocf-quiz-q-${currentQuestion.value.id}` : undefined)

const parsedOptions = computed<string[]>(() => {
  const q = currentQuestion.value
  if (!q) return []
  const opts = q.options
  if (!opts) return []
  if (Array.isArray(opts)) return opts as string[]
  try {
    const parsed = JSON.parse(String(opts))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
})

function isMultiAnswerChecked(questionId: string, idx: number): boolean {
  return (multiAnswerSelections.value[questionId] || []).includes(idx)
}

function toggleMultiAnswer(questionId: string, idx: number) {
  const current = multiAnswerSelections.value[questionId] || []
  const pos = current.indexOf(idx)
  if (pos >= 0) {
    multiAnswerSelections.value[questionId] = current.filter(i => i !== idx)
  } else {
    multiAnswerSelections.value[questionId] = [...current, idx].sort((a, b) => a - b)
  }
}

function isAnswered(q: CurrentStepQuestion): boolean {
  if (q.question_type === 'multi_answer') {
    return (multiAnswerSelections.value[q.id]?.length ?? 0) > 0
  }
  return ((quizAnswers.value[q.id] || '') as string).toString().trim().length > 0
}

const unansweredIndexes = computed(() =>
  quizQuestions.value.flatMap((q, idx) => (isAnswered(q) ? [] : [idx]))
)

const allAnswered = computed(() => unansweredIndexes.value.length === 0)

// A survey: every question optional, nothing graded, sent without confirmation.
const isSurvey = computed(() => props.step.step_type === 'survey')

// Exam mode has no "Try again", so its confirmation must read as final.
const isExam = computed(() => !props.step.show_immediate_feedback)

const isPartialScoring = computed(() => isPartialScoringMode(props.step.quiz_scoring_mode))
const scoringRule = computed(() => props.step.quiz_scoring_mode === 'partial_question_floor'
  ? t('scenarioPanel.partialQuestionFloorRule')
  : t('scenarioPanel.partialScoringRule'))

const pointsTotal = computed(() => optionPointsTotal(props.result?.per_question_results ?? []))

const awaitsReview = computed(() => !!props.result && quizResultAwaitsReview(props.step, props.result))

const showConfirm = ref(false)

function goBackTo(idx: number) {
  quizCurrentIndex.value = idx
  showConfirm.value = false
}

function findQuestionText(questionId: string): string {
  const q = quizQuestions.value.find(x => x.id === questionId)
  return q?.question_text || ''
}

// An answer as the backend stores it (option index, JSON index list, 'true',
// free text), in the words the learner saw.
function formatAnswer(questionId: string, raw: string): string {
  if (!raw) return ''
  const q = quizQuestions.value.find(x => x.id === questionId)
  if (!q) return raw
  // multiple_choice: the index as a string — translate into the option text
  if (q.question_type === 'multiple_choice') {
    const opts = parseQuestionOptions(q)
    const idx = Number(raw)
    if (!Number.isNaN(idx) && opts[idx] !== undefined) return opts[idx]
    return raw
  }
  // multi_answer: a JSON array of indices — translate into joined option texts
  if (q.question_type === 'multi_answer') {
    try {
      const arr = JSON.parse(raw)
      if (Array.isArray(arr)) {
        const opts = parseQuestionOptions(q)
        return arr.map((i: number) => opts[i]).filter(Boolean).join(', ')
      }
    } catch {
      // fall through
    }
    return raw
  }
  if (q.question_type === 'true_false') {
    if (raw === 'true') return t('scenarioPanel.true')
    if (raw === 'false') return t('scenarioPanel.false')
  }
  return raw
}

// An answer as HTML: the author's options keep their inline markdown; a
// learner's free text is shown as typed.
const OPTION_ANSWER_TYPES = ['multiple_choice', 'multi_answer', 'true_false']
function answerHtml(questionId: string, raw: string): string {
  const text = formatAnswer(questionId, raw)
  const q = quizQuestions.value.find(x => x.id === questionId)
  if (q && OPTION_ANSWER_TYPES.includes(q.question_type)) return renderInlineMarkdown(text)
  return text.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
}

// What the learner answered: recorded by the backend when the quiz is
// revisited, otherwise what this panel just submitted.
function optionsOf(questionId: string): string[] {
  const q = quizQuestions.value.find(x => x.id === questionId)
  return q ? parseQuestionOptions(q) : []
}

function submittedAnswer(questionId: string): string {
  if (props.step.quiz_answers) return props.step.quiz_answers[questionId] ?? ''
  const q = quizQuestions.value.find(x => x.id === questionId)
  return q ? answerOf(q) : ''
}

function answerOf(q: CurrentStepQuestion): string {
  if (q.question_type === 'multi_answer') {
    return JSON.stringify(multiAnswerSelections.value[q.id] || [])
  }
  return (quizAnswers.value[q.id] || '').toString()
}

function parseQuestionOptions(q: CurrentStepQuestion): string[] {
  if (!q.options) return []
  if (Array.isArray(q.options)) return q.options as string[]
  try {
    const parsed = JSON.parse(String(q.options))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

// Persist quiz state across refresh — scoped per session+step
const quizStorageKey = computed(() => {
  if (!props.step) return ''
  return `ocf-quiz-${props.scenarioSessionId}-${props.step.step_order}`
})

function loadQuizFromStorage() {
  if (!quizStorageKey.value) return
  try {
    const raw = localStorage.getItem(quizStorageKey.value)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      quizAnswers.value = parsed.answers && typeof parsed.answers === 'object' ? parsed.answers : {}
      multiAnswerSelections.value = parsed.multi && typeof parsed.multi === 'object' ? parsed.multi : {}
      const idx = Number(parsed.idx)
      if (!Number.isNaN(idx) && idx >= 0 && idx < quizQuestions.value.length) {
        quizCurrentIndex.value = idx
      }
    }
  } catch {
    // Ignore corrupt storage
  }
}

function saveQuizToStorage() {
  if (!quizStorageKey.value) return
  try {
    localStorage.setItem(quizStorageKey.value, JSON.stringify({
      answers: quizAnswers.value,
      multi: multiAnswerSelections.value,
      idx: quizCurrentIndex.value
    }))
  } catch {
    // Storage unavailable / quota — silently ignore
  }
}

function clearQuizStorage() {
  if (!quizStorageKey.value) return
  try {
    localStorage.removeItem(quizStorageKey.value)
  } catch {
    // ignore
  }
}

function resetQuizState() {
  showConfirm.value = false
  quizCurrentIndex.value = 0
  quizAnswers.value = {}
  multiAnswerSelections.value = {}
}

// Reset + restore persisted answers whenever the session or step changes.
watch(
  () => [props.scenarioSessionId, props.step.step_order],
  () => {
    resetQuizState()
    loadQuizFromStorage()
  },
  { immediate: true }
)

// Clear persisted answers once the quiz has been graded.
watch(
  () => props.result,
  (result) => {
    if (result) clearQuizStorage()
  }
)

// Persist answers/index while the quiz is still unsubmitted.
watch(
  [quizAnswers, multiAnswerSelections, quizCurrentIndex],
  () => {
    if (!props.result) {
      saveQuizToStorage()
    }
  },
  { deep: true }
)

// Unanswered questions go out as "" (multi-answer: "[]") and score 0.
function confirmSubmit() {
  showConfirm.value = false
  if (props.isSubmitting || !props.isActive) return
  const payload: Record<string, string> = {}
  for (const q of quizQuestions.value) {
    payload[q.id] = answerOf(q)
  }
  emit('submit', payload)
}

function onTryAgain() {
  emit('retry')
  resetQuizState()
}
</script>

<style scoped>
.quiz-step {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.ocf-quiz-card {
  display: flex;
  flex-direction: column;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xs);
}

.ocf-quiz-card-header {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  background: var(--color-bg-sunken);
  border-bottom: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg) var(--border-radius-lg) 0 0;
}

.ocf-quiz-tile {
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-quiz-card-title {
  min-width: 0;
  font-size: 17px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.quiz-position {
  margin-left: auto;
  flex: 0 0 auto;
  font-size: var(--font-size-sm);
  color: var(--color-text-muted);
}

.ocf-quiz-card-body {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 24px;
}

.quiz-question {
  min-width: 0;
  max-width: 720px;
  margin: 0;
  padding: 0;
  border: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 15px;
  line-height: 1.5;
  color: var(--color-text-secondary);
}

/* Code spans in a question or an answer, as in the step text. */
.quiz-step :deep(code) {
  padding: 1px 5px;
  border-radius: var(--border-radius-sm);
  background: var(--color-bg-sunken);
  font-family: var(--font-family-monospace);
  font-size: 0.9em;
}

.quiz-question-text {
  padding: 0 0 10px;
  font-size: 20px;
  font-weight: var(--font-weight-bold);
  line-height: 1.3;
  color: var(--color-text-primary);
}

.quiz-options {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.quiz-option {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  padding: 0 14px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  cursor: pointer;
  color: var(--color-text-primary);
}

.quiz-option:hover {
  border-color: var(--color-border-medium);
}

.quiz-option--checked,
.quiz-option--checked:hover {
  border-color: var(--color-primary);
  background: var(--color-primary-bg);
}

.quiz-option input[type="radio"],
.quiz-option input[type="checkbox"] {
  width: 18px;
  height: 18px;
  margin: 0;
  flex-shrink: 0;
  accent-color: var(--color-primary);
}

.quiz-option span {
  flex: 1;
  padding: 10px 0;
}

.quiz-tf {
  flex-direction: row;
}

.quiz-tf .quiz-option {
  flex: 1;
}

.quiz-free-input {
  width: 100%;
  min-height: 48px;
  font-family: inherit;
  resize: vertical;
  padding: 10px 14px;
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-lg);
  font-size: 15px;
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
}

.quiz-free-input:focus {
  outline: none;
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-bg);
}

.quiz-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 16px 24px;
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-quiz-btn {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 var(--spacing-md);
  border: var(--border-width-thin) solid var(--color-border-medium);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  color: var(--color-text-primary);
  font: inherit;
  font-size: var(--font-size-control);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
}

.ocf-quiz-btn:hover:not(:disabled) {
  background: var(--color-bg-tertiary);
}

.ocf-quiz-btn--primary {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-white);
  font-size: 16px;
  font-weight: var(--font-weight-bold);
}

.ocf-quiz-btn--primary:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.ocf-quiz-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quiz-submit {
  flex: 0 1 280px;
}

.ocf-quiz-rule {
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-xs);
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
}

.ocf-quiz-navigator,
.ocf-quiz-confirm-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

/* Fixed box: the border is always there (only its colour changes) so the
   current/answered states never resize a button. */
.ocf-quiz-nav-item {
  width: 2rem;
  height: 2rem;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-secondary);
  background: var(--color-bg-primary);
  border: 2px dashed var(--color-border-medium);
  border-radius: var(--border-radius-md);
  cursor: pointer;
  transition: background var(--transition-fast), border-color var(--transition-fast);
}

.ocf-quiz-nav-item:hover {
  border-color: var(--color-primary);
}

.ocf-quiz-nav-item--answered {
  border-style: solid;
  border-color: var(--color-primary);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-quiz-nav-item--current {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

.ocf-quiz-confirm {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  color: var(--color-text-primary);
}

.ocf-quiz-confirm p {
  margin: 0;
}

.ocf-quiz-confirm-warning {
  display: flex;
  gap: var(--spacing-xs);
  align-items: baseline;
  font-weight: var(--font-weight-semibold);
  color: var(--color-warning);
}

.ocf-quiz-confirm-warning--exam {
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-danger-bg);
  border: var(--border-width-thin) solid var(--color-danger-border);
  border-radius: var(--border-radius-md);
  color: var(--color-danger);
}

.ocf-quiz-recorded {
  margin: 0;
  padding: var(--spacing-md);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-sm);
  background: var(--color-success-bg);
  border: var(--border-width-thin) solid var(--color-success-border);
  border-radius: var(--border-radius-md);
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

.ocf-quiz-recorded svg {
  color: var(--color-success);
}

.quiz-results {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.quiz-results-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-sm);
}

.quiz-results-score {
  margin: 0;
  padding: var(--spacing-md);
  background: var(--scenario-node-quiz-bg);
  border: var(--border-width-thin) solid var(--scenario-node-quiz);
  border-radius: var(--border-radius-md);
  color: var(--scenario-node-quiz);
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-semibold);
  text-align: center;
}

.quiz-breakdown {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.quiz-breakdown-item {
  padding: var(--spacing-sm);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-md);
  background: var(--color-bg-primary);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
}

.quiz-breakdown-item.is-correct {
  border-color: var(--color-success-border);
  background: var(--color-success-bg);
}

.quiz-breakdown-item.is-incorrect {
  border-color: var(--color-danger-border);
  background: var(--color-danger-bg);
}

.qb-line {
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-primary);
}

.qb-points {
  flex-shrink: 0;
  font-weight: var(--font-weight-semibold);
  color: var(--color-primary);
  white-space: nowrap;
}

.is-correct .qb-line svg {
  color: var(--color-success);
}

.is-incorrect .qb-line svg {
  color: var(--color-danger);
}

.qb-text {
  flex: 1;
  font-weight: var(--font-weight-medium);
  line-height: var(--line-height-relaxed);
}

.qb-yours,
.qb-correct {
  font-size: var(--font-size-xs);
  color: var(--color-text-secondary);
  padding-left: calc(var(--font-size-sm) + var(--spacing-sm));
}

.qb-yours strong,
.qb-correct strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
  margin-right: var(--spacing-xs);
}

.qb-explanation {
  font-size: var(--font-size-xs);
  font-style: italic;
  color: var(--color-text-secondary);
  padding-left: calc(var(--font-size-sm) + var(--spacing-sm));
}
</style>
