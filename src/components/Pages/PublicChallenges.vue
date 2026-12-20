<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The public challenges (/challenges), as the home board draws them: the promise,
 * the newest challenge at full size, the earlier ones as posters, how it
 * works, the trainers' band and the footer, with the e-mail strip that
 * brings the next challenge ("Me prévenir").
 */
-->

<template>
  <PublicChallengeShell nav="full">
    <div class="labinux-challenges">
      <section class="labinux-challenges-hero">
        <ShowcasePromise :title="t('challengesPage.promise')" :accent="t('challengesPage.promiseAccent')" :sub="t('challengesPage.promiseSub')" />

        <!-- The newest challenge: the whole block is its link. -->
        <ChallengeBillboard
          v-if="newest"
          :challenge="newest"
          :availability="availability"
          tag="router-link"
          :to="`/challenges/${newest.number}?start=1`"
          data-testid="challenges-card"
        >
          <template v-if="hasLevels(newest)" #meta>
            <span class="labinux-challenges-levels"><ChallengeLevelBadge v-for="l in challengeLevels(newest)" :key="l.level" :level="l.level" /></span>
          </template>
          <template #actions>
            <!-- Two levels: the link opens the level choice, and says so. -->
            <span class="labinux-challenges-go"><Play :size="16" aria-hidden="true" />{{ t(hasLevels(newest) ? 'challengesPage.chooseLevel' : 'challengesPage.play') }}</span>
            <span class="labinux-challenges-chips">{{ t('challengesPage.chips') }}</span>
          </template>
        </ChallengeBillboard>

        <!-- The next challenge, and the e-mail that brings it. -->
        <ChallengeSubscribeForm v-if="loaded" variant="strip" :submit-label="t('challengesPage.notify')" data-testid="challenges-notify">
          <template #head>
            <span class="labinux-challenges-next">
              <span class="labinux-challenges-next-tile"><CalendarDays :size="16" aria-hidden="true" /></span>
              <span v-if="nextPublishAt">{{ t('challengesPage.nextTitle') }} <span class="labinux-challenges-next-when">{{ nextDate }}</span></span>
              <span v-else>{{ t('challengesPage.nextUnknown') }}</span>
            </span>
          </template>
        </ChallengeSubscribeForm>

        <p v-if="failed" class="labinux-challenges-empty">{{ t('challengesPage.failed') }}</p>
        <p v-else-if="loaded && challenges.length === 0" class="labinux-challenges-empty">{{ t('challengesPage.none') }}</p>
      </section>

      <!-- The earlier challenges, as posters. -->
      <ShowcaseSection v-if="older.length" :title="t('challengesPage.older')" :sub="t('challengesPage.olderSub')">
        <template #posters>
          <ShowcasePoster v-for="c in older" :key="c.number" :seed="c.number" :tag="`#${c.number}`" :title="challengeText(c, 'title', locale)" :to="`/challenges/${c.number}?start=1`" :cta="t('challengesPage.posterCta')" data-testid="challenges-card">
            <template #foot>
              <!-- One line per level: its badge, then its own time, in two aligned
                   columns. A challenge with one level shows its time alone. -->
              <span v-if="hasLevels(c)" class="labinux-challenges-poster-levels">
                <template v-for="l in challengeLevels(c)" :key="l.level">
                  <ChallengeLevelBadge :level="l.level" />
                  <span class="labinux-challenges-poster-minutes">{{ t('challengesPage.minutes', { minutes: l.estimated_minutes }) }}</span>
                </template>
              </span>
              <span v-else class="labinux-challenges-poster-minutes">{{ t('challengesPage.minutes', { minutes: c.estimated_minutes }) }}</span>
            </template>
          </ShowcasePoster>
        </template>
      </ShowcaseSection>

      <ShowcaseSection id="how" :title="t('challengesPage.howTitle')">
        <ol class="labinux-challenges-how-list">
          <li v-for="n in 3" :key="n" class="labinux-challenges-how-item">
            <span class="labinux-challenges-how-n">{{ n }}</span>
            <span class="labinux-challenges-how-title">{{ t(`challengesPage.how${n}Title`) }}</span>
            <span class="labinux-challenges-how-text">{{ t(`challengesPage.how${n}Text`) }}</span>
          </li>
        </ol>
      </ShowcaseSection>

      <!-- After the list has loaded, so the list does not push it down. -->
      <section v-if="loaded" id="formateurs" class="labinux-challenges-trainers" data-testid="challenges-trainers">
        <span class="labinux-challenges-trainers-kicker">{{ t('challengesPage.trainersKicker') }}</span>
        <span class="labinux-challenges-trainers-title">{{ t('challengesPage.trainersTitle') }}</span>
        <span class="labinux-challenges-trainers-text">{{ t('challengesPage.trainersText') }}</span>
        <span class="labinux-challenges-trainers-text" data-testid="challenges-trainers-price">{{ t('challengesPage.trainersPrice', {
          monthly: formatCurrency(TRAINER_OFFER.monthly, 'EUR', locale),
          seat: formatCurrency(TRAINER_OFFER.seatPerLearnerDay, 'EUR', locale)
        }) }}</span>
        <a class="labinux-challenges-trainers-cta" :href="TRAINER_CTA_URL" target="_blank" rel="noopener">{{ t('challengesPage.trainersCta') }}</a>
        <span class="labinux-challenges-trainers-text" data-testid="challenges-trainers-orgs">
          {{ t('challengesPage.organisations') }}
          <a class="labinux-challenges-trainers-link" :href="ORGANISATION_CTA_URL" target="_blank" rel="noopener">{{ t('challengesPage.organisationsCta') }}</a>
        </span>
      </section>
    </div>

    <footer class="labinux-challenges-footer">
      <div class="labinux-challenges-footer-inner">
        <InstanceBrand />
        <a :href="TRAINER_CTA_URL" target="_blank" rel="noopener">{{ t('challengesPage.footerTrainers') }}</a>
        <router-link to="/legal">{{ t('challengesPage.legal') }}</router-link>
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ t('challengesPage.contact') }}</a>
        <span class="labinux-challenges-footer-copy">Copyright © {{ year }} {{ COMPANY.name }}</span>
      </div>
    </footer>
  </PublicChallengeShell>
</template>

<script setup lang="ts">
import { CalendarDays, Play } from 'lucide-vue-next'
import { ref, computed, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import {
  publicChallengeService, challengeText, challengeLevels, TRAINER_CTA_URL, ORGANISATION_CTA_URL, TRAINER_OFFER,
  type PublicChallenge, type ChallengeAvailability
} from '../../services/domain/challenges/publicChallengeService'
import { COMPANY } from '../../config/company'
import { formatCurrency } from '../../utils/formatters'
import { SUPPORT_EMAIL } from '../../config/contact'
import PublicChallengeShell from '../Challenges/PublicChallengeShell.vue'
import ChallengeBillboard from '../Challenges/ChallengeBillboard.vue'
import ChallengeLevelBadge from '../Challenges/ChallengeLevelBadge.vue'
import InstanceBrand from '../Common/InstanceBrand.vue'
import ShowcasePoster from '../Showcase/ShowcasePoster.vue'
import ShowcasePromise from '../Showcase/ShowcasePromise.vue'
import ShowcaseSection from '../Showcase/ShowcaseSection.vue'
import ChallengeSubscribeForm from '../Challenges/ChallengeSubscribeForm.vue'
import { intlLocale } from '../../utils/formatters'

const { t, locale } = useTranslations({
  en: {
    challengesPage: {
      promise: 'Learn Linux by doing,',
      promiseAccent: 'in a real terminal.',
      promiseSub: 'A real bash, right in your browser. Nothing to install, no account to create.',
      play: 'Take the challenge',
      chooseLevel: 'Choose your level',
      chips: 'No account · Free',
      nextTitle: 'Next challenge',
      nextUnknown: 'Get the next challenge by email',
      notify: 'Remind me',
      older: 'Previous challenges',
      olderSub: 'All replayable, all free.',
      minutes: '{minutes} min',
      posterCta: 'Play',
      none: 'The first challenge is coming soon.',
      failed: 'The challenges could not be loaded. Reload the page.',
      howTitle: 'How it works',
      how1Title: 'One click, one terminal',
      how1Text: 'The link starts a Debian machine in your browser. No account, nothing to install.',
      how2Title: 'A problem to fix',
      how2Text: 'A real situation in a few steps. An automatic check tells you when it works.',
      how3Title: 'Your time to share',
      how3Text: 'Challenge your colleagues. Create an account if you want to keep your results.',
      trainersKicker: 'Do you teach Linux?',
      trainersTitle: 'This challenge was just a taste.',
      trainersText: 'Docker, Kubernetes, security, capture the flag (hidden flags your learners must find), real DevOps failures: for your class, you create far richer labs that last for hours. You see live where each learner gets stuck, and you reuse your existing exercises.',
      trainersPrice: 'The Trainer plan costs {monthly} a month, VAT included. Your learners buy nothing: you give them seats, from {seat} per learner per day.',
      trainersCta: 'Discover Labinux for trainers',
      organisations: 'Are you a training organisation? We build with you the solution you need, with far more possibilities.',
      organisationsCta: 'Let\'s talk',
      footerTrainers: 'Labinux for trainers',
      legal: 'Legal notice',
      contact: 'Contact'
    }
  },
  fr: {
    challengesPage: {
      promise: 'Apprendre Linux en le pratiquant,',
      promiseAccent: 'dans un vrai terminal.',
      promiseSub: 'Un vrai bash, directement dans votre navigateur. Rien à installer, pas de compte à créer.',
      play: 'Relever le défi',
      chooseLevel: 'Choix du niveau',
      chips: 'Sans compte · Gratuit',
      nextTitle: 'Prochain défi',
      nextUnknown: 'Recevez le prochain défi par e-mail',
      notify: 'Me prévenir',
      older: 'Les défis précédents',
      olderSub: 'Tous rejouables, tous gratuits.',
      minutes: '{minutes} min',
      posterCta: 'Jouer',
      none: 'Le premier défi arrive bientôt.',
      failed: 'Les défis n\'ont pas pu être chargés. Rechargez la page.',
      howTitle: 'Comment ça marche',
      how1Title: 'Un clic, un terminal',
      how1Text: 'Le lien démarre une machine Debian dans votre navigateur. Pas de compte, rien à installer.',
      how2Title: 'Un problème à régler',
      how2Text: 'Une panne bien réelle, à régler en quelques étapes. Une vérification automatique vous dit quand c\'est réglé.',
      how3Title: 'Votre temps à partager',
      how3Text: 'Défiez vos collègues. Laissez votre e-mail si vous voulez garder vos temps.',
      trainersKicker: 'Vous formez à Linux ?',
      trainersTitle: 'Ce défi n\'était qu\'un avant-goût.',
      trainersText: 'Docker, Kubernetes, sécurité, capture the flag (des drapeaux cachés que l\'apprenant doit trouver), pannes DevOps en conditions réelles\u00a0: pour votre classe, vous créez des labs bien plus complets, sur plusieurs heures. Vous voyez en direct où chaque apprenant bloque, et vous reprenez vos TP existants.',
      trainersPrice: 'L\'offre Formateur coûte {monthly} TTC par mois. Vos apprenants n\'achètent rien\u00a0: vous leur attribuez des sièges, à partir de {seat} par apprenant et par jour.',
      trainersCta: 'Découvrir Labinux pour les formateurs',
      organisations: 'Vous êtes un organisme de formation\u00a0? Nous construisons avec vous la solution qu\'il vous faut, avec bien plus de possibilités.',
      organisationsCta: 'Parlons-en',
      footerTrainers: 'Labinux pour les formateurs',
      legal: 'Mentions légales',
      contact: 'Contact'
    }
  }
})

const challenges = ref<PublicChallenge[]>([])
const nextPublishAt = ref<string | null>(null)
const nextDate = computed(() => nextPublishAt.value
  ? new Date(nextPublishAt.value).toLocaleDateString(intlLocale(locale.value), { weekday: 'long', day: 'numeric', month: 'long' })
  : '')
const availability = ref<ChallengeAvailability | null>(null)
const loaded = ref(false)
const failed = ref(false)
const year = new Date().getFullYear()

// The list comes newest first: the first is the billboard, the rest the posters.
const newest = computed(() => challenges.value[0] ?? null)
const older = computed(() => challenges.value.slice(1))

// One level needs no badge: the card looks as it always did.
const hasLevels = (c: PublicChallenge) => challengeLevels(c).length > 1

onMounted(async () => {
  try {
    const list = await publicChallengeService.list()
    challenges.value = list.challenges
    nextPublishAt.value = list.next_publish_at
  } catch {
    failed.value = true
  } finally {
    loaded.value = true
  }
  availability.value = await publicChallengeService.availability().catch(() => null)
})
</script>

<style scoped>
/* The home board's column: 1320 px, 32 px sides. */
.labinux-challenges {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 40px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.labinux-challenges-hero {
  display: flex;
  flex-direction: column;
  gap: 36px;
}

.labinux-challenges-go {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 15px 28px;
  border-radius: var(--border-radius-pill);
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  font-size: 18px;
  font-weight: 800;
}

.labinux-challenges-chips {
  font-size: var(--font-size-control);
  color: #94a3b8;
}

.labinux-challenges-next {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.labinux-challenges-next-tile {
  flex: 0 0 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.labinux-challenges-next-when { color: var(--color-link); }

.labinux-challenges-empty {
  margin: 0;
  color: var(--color-text-muted);
}

.labinux-challenges-poster-levels {
  display: grid;
  grid-template-columns: auto auto;
  align-items: center;
  justify-items: start;
  gap: 6px 8px;
}

.labinux-challenges-poster-minutes { color: var(--color-text-muted); white-space: nowrap; }

.labinux-challenges-levels {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.labinux-challenges-how-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  /* The list sat 20px under its title; a section puts 14px. */
  margin: 6px 0 0;
  padding: 0;
  list-style: none;
}

.labinux-challenges-how-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xs);
}

.labinux-challenges-how-n {
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
  font-size: var(--font-size-xl);
  font-weight: 800;
}

.labinux-challenges-how-title {
  font-size: 19px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.labinux-challenges-how-text {
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-text-muted);
}

/* The trainers' band: the landing's gradient. */
.labinux-challenges-trainers {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  margin-bottom: 72px;
  padding: 56px 40px 64px;
  border-radius: 20px 20px 80px 80px;
  background: var(--gradient-brand);
  color: var(--color-on-brand);
  text-align: center;
}

.labinux-challenges-trainers-kicker {
  font-size: var(--font-size-control);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.labinux-challenges-trainers-title {
  max-width: 760px;
  font-size: var(--font-size-4xl);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.labinux-challenges-trainers-text {
  max-width: 640px;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: #1e293b;
}

.labinux-challenges-trainers-link {
  color: inherit;
  font-weight: 700;
  text-decoration: underline;
}

.labinux-challenges-trainers-cta {
  margin-top: 8px;
  padding: 15px 26px;
  border-radius: var(--border-radius-pill);
  background: #0f172a;
  color: #ffffff;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.labinux-challenges-trainers-cta:hover { color: #ffffff; text-decoration: none; }

.labinux-challenges-footer {
  margin: 0 -16px -16px;
  background: var(--color-bg-tertiary);
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.labinux-challenges-footer-inner {
  max-width: 1320px;
  margin: 0 auto;
  padding: 32px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 28px;
  font-size: var(--font-size-control);
  color: var(--color-text-muted);
}

.labinux-challenges-footer-inner a { color: var(--color-text-muted); }

.labinux-challenges-footer-copy { margin-left: auto; }
/* A lucide icon here takes its size from the box's font-size. */
.labinux-challenges-next-tile svg {
  width: 1em;
  height: 1em;
}

</style>
