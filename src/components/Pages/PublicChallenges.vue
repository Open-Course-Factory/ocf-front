<!--
/*
 * Open Course Factory - Front
 * Copyright (C) 2023-2026 Labinux
 *
 * The public challenges (/defis), as the home board draws them: the promise,
 * the newest challenge at full size, the earlier ones as posters, how it
 * works, the trainers' band and the footer, with the e-mail strip that
 * brings the next challenge ("Me prévenir").
 */
-->

<template>
  <PublicChallengeShell nav="full">
    <div class="ocf-defis">
      <section class="ocf-defis-hero">
        <div class="ocf-defis-promise">
          <h1 class="ocf-defis-promise-title">{{ t('defis.promise') }} <span class="ocf-defis-accent">{{ t('defis.promiseAccent') }}</span></h1>
          <p class="ocf-defis-promise-sub">{{ t('defis.promiseSub') }}</p>
        </div>

        <!-- The newest challenge: the whole block is its link. -->
        <ChallengeBillboard
          v-if="newest"
          :challenge="newest"
          :availability="availability"
          tag="router-link"
          :to="`/defi/${newest.number}?start=1`"
          data-testid="defis-card"
        >
          <template #actions>
            <span class="ocf-defis-go"><Play :size="16" aria-hidden="true" />{{ t('defis.play') }}</span>
            <span class="ocf-defis-chips">{{ t('defis.chips') }}</span>
          </template>
        </ChallengeBillboard>

        <!-- The next challenge, and the e-mail that brings it. -->
        <ChallengeSubscribeForm v-if="loaded" variant="strip" :submit-label="t('defis.notify')" data-testid="defis-notify">
          <template #head>
            <span class="ocf-defis-next">
              <span class="ocf-defis-next-tile"><CalendarDays :size="16" aria-hidden="true" /></span>
              <span v-if="nextPublishAt">{{ t('defis.nextTitle') }} <span class="ocf-defis-next-when">{{ nextDate }}</span></span>
              <span v-else>{{ t('defis.nextUnknown') }}</span>
            </span>
          </template>
        </ChallengeSubscribeForm>

        <p v-if="failed" class="ocf-defis-empty">{{ t('defis.failed') }}</p>
        <p v-else-if="loaded && challenges.length === 0" class="ocf-defis-empty">{{ t('defis.none') }}</p>
      </section>

      <!-- The earlier challenges, as posters. -->
      <section v-if="older.length" class="ocf-defis-row">
        <div class="ocf-defis-row-head">
          <h2 class="ocf-defis-h2">{{ t('defis.older') }}</h2>
          <span class="ocf-defis-row-sub">{{ t('defis.olderSub') }}</span>
        </div>
        <div class="ocf-defis-posters">
          <router-link v-for="c in older" :key="c.number" :to="`/defi/${c.number}?start=1`" class="ocf-defis-poster" data-testid="defis-card">
            <span class="ocf-defis-poster-art" :style="posterStyle(c.number)">
              <Terminal :size="16" class="ocf-defis-poster-motif" aria-hidden="true" />
              <span class="ocf-defis-poster-tag">#{{ c.number }}</span>
              <span class="ocf-defis-poster-title">{{ challengeText(c, 'title', locale) }}</span>
            </span>
            <span class="ocf-defis-poster-foot">
              <span class="ocf-defis-poster-meta">{{ t('defis.minutes', { minutes: c.estimated_minutes }) }}</span>
              <span class="ocf-defis-poster-cta">{{ t('defis.posterCta') }} ›</span>
            </span>
          </router-link>
        </div>
      </section>

      <section id="how" class="ocf-defis-how">
        <h2 class="ocf-defis-h2">{{ t('defis.howTitle') }}</h2>
        <ol class="ocf-defis-how-list">
          <li v-for="n in 3" :key="n" class="ocf-defis-how-item">
            <span class="ocf-defis-how-n">{{ n }}</span>
            <span class="ocf-defis-how-title">{{ t(`defis.how${n}Title`) }}</span>
            <span class="ocf-defis-how-text">{{ t(`defis.how${n}Text`) }}</span>
          </li>
        </ol>
      </section>

      <!-- After the list has loaded, so the list does not push it down. -->
      <section v-if="loaded" id="formateurs" class="ocf-defis-trainers" data-testid="defis-trainers">
        <span class="ocf-defis-trainers-kicker">{{ t('defis.trainersKicker') }}</span>
        <span class="ocf-defis-trainers-title">{{ t('defis.trainersTitle') }}</span>
        <span class="ocf-defis-trainers-text">{{ t('defis.trainersText') }}</span>
        <span class="ocf-defis-trainers-text" data-testid="defis-trainers-price">{{ t('defis.trainersPrice', {
          monthly: formatCurrency(TRAINER_OFFER.monthly, 'EUR', locale),
          seat: formatCurrency(TRAINER_OFFER.seatPerLearnerDay, 'EUR', locale)
        }) }}</span>
        <a class="ocf-defis-trainers-cta" :href="TRAINER_CTA_URL" target="_blank" rel="noopener">{{ t('defis.trainersCta') }}</a>
      </section>
    </div>

    <footer class="ocf-defis-footer">
      <div class="ocf-defis-footer-inner">
        <InstanceBrand />
        <a :href="TRAINER_CTA_URL" target="_blank" rel="noopener">{{ t('defis.footerTrainers') }}</a>
        <router-link to="/legal">{{ t('defis.legal') }}</router-link>
        <a :href="`mailto:${SUPPORT_EMAIL}`">{{ t('defis.contact') }}</a>
        <span class="ocf-defis-footer-copy">Copyright © {{ year }} {{ COMPANY.name }}</span>
      </div>
    </footer>
  </PublicChallengeShell>
</template>

<script setup lang="ts">
import { CalendarDays, Play, Terminal } from 'lucide-vue-next'
import { ref, computed, onMounted } from 'vue'
import { useTranslations } from '../../composables/useTranslations'
import {
  publicChallengeService, challengeText, posterPalette, TRAINER_CTA_URL, TRAINER_OFFER,
  type PublicChallenge, type ChallengeAvailability
} from '../../services/domain/challenges/publicChallengeService'
import { COMPANY } from '../../config/company'
import { formatCurrency } from '../../utils/formatters'
import { SUPPORT_EMAIL } from '../../config/contact'
import PublicChallengeShell from '../Challenges/PublicChallengeShell.vue'
import ChallengeBillboard from '../Challenges/ChallengeBillboard.vue'
import InstanceBrand from '../Common/InstanceBrand.vue'
import ChallengeSubscribeForm from '../Challenges/ChallengeSubscribeForm.vue'
import { intlLocale } from '../../utils/formatters'

const { t, locale } = useTranslations({
  en: {
    defis: {
      promise: 'Learn Linux by doing it,',
      promiseAccent: 'in a real terminal.',
      promiseSub: 'A real bash, right in your browser. Nothing to install, no account to create.',
      play: 'Take the challenge',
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
      how1Text: 'The link opens a real Linux machine in your browser. No account, nothing to install.',
      how2Title: 'A problem to fix',
      how2Text: 'A real situation in a few steps. An automatic check tells you when it works.',
      how3Title: 'Your time to share',
      how3Text: 'Challenge your colleagues. Create an account if you want to keep your results.',
      trainersKicker: 'Do you teach Linux?',
      trainersTitle: 'This is what your learners will experience.',
      trainersText: 'Create this kind of lab for your class, follow each learner live, and reuse your existing exercises.',
      trainersPrice: 'The Trainer plan costs {monthly} a month, VAT included. Your learners buy nothing: you give them seats, from {seat} per learner per day.',
      trainersCta: 'Discover Labinux for trainers',
      footerTrainers: 'Labinux for trainers',
      legal: 'Legal notice',
      contact: 'Contact'
    }
  },
  fr: {
    defis: {
      promise: 'Apprendre Linux en le faisant,',
      promiseAccent: 'dans un vrai terminal.',
      promiseSub: 'Un vrai bash, directement dans votre navigateur. Rien à installer, pas de compte à créer.',
      play: 'Relever le défi',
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
      how1Text: 'Le lien ouvre une vraie machine Linux dans votre navigateur. Pas de compte, rien à installer.',
      how2Title: 'Un problème à régler',
      how2Text: 'Une situation réelle en quelques étapes. Une vérification automatique vous dit quand c\'est bon.',
      how3Title: 'Votre temps à partager',
      how3Text: 'Défiez vos collègues. Créez un compte si vous voulez garder vos résultats.',
      trainersKicker: 'Vous formez à Linux ?',
      trainersTitle: 'Voilà ce que vivront vos apprenants.',
      trainersText: 'Créez ce type de lab pour votre classe, suivez chaque apprenant en direct, et reprenez vos TP existants.',
      trainersPrice: 'L\'offre Formateur coûte {monthly} TTC par mois. Vos apprenants n\'achètent rien\u00a0: vous leur attribuez des sièges, à partir de {seat} par apprenant et par jour.',
      trainersCta: 'Découvrir Labinux pour les formateurs',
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

function posterStyle(number: number) {
  const p = posterPalette(number)
  return { '--poster-bg': p.bg, '--poster-motif': p.motif, '--poster-fg': p.fg }
}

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
.ocf-defis {
  width: 100%;
  max-width: 1320px;
  margin: 0 auto;
  padding: 40px 16px 0;
  display: flex;
  flex-direction: column;
  gap: 40px;
}

.ocf-defis-hero {
  display: flex;
  flex-direction: column;
  gap: 36px;
}

.ocf-defis-promise {
  display: flex;
  flex-direction: column;
  gap: 16px;
  max-width: 760px;
}

.ocf-defis-promise-title {
  margin: 0;
  font-size: var(--font-size-display-md);
  line-height: 1.05;
  font-weight: 800;
  letter-spacing: -0.025em;
  color: var(--color-text-primary);
}

.ocf-defis-accent { color: var(--color-link); }

.ocf-defis-promise-sub {
  margin: 0;
  font-size: var(--font-size-xl);
  line-height: 1.55;
  color: var(--color-text-muted);
}

.ocf-defis-go {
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

.ocf-defis-chips {
  font-size: var(--font-size-control);
  color: #94a3b8;
}

.ocf-defis-next {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-defis-next-tile {
  flex: 0 0 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--border-radius-lg);
  background: var(--color-primary-bg);
  color: var(--color-link);
}

.ocf-defis-next-when { color: var(--color-link); }

.ocf-defis-empty {
  margin: 0;
  color: var(--color-text-muted);
}

.ocf-defis-row {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.ocf-defis-row-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 14px;
}

.ocf-defis-h2 {
  margin: 0;
  font-size: var(--font-size-2xl);
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
}

.ocf-defis-row-sub {
  font-size: var(--font-size-base);
  color: var(--color-text-muted);
}

.ocf-defis-posters {
  display: flex;
  gap: 16px;
  overflow-x: auto;
  padding: 6px 2px 14px;
}

.ocf-defis-poster {
  flex: 0 0 280px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-xl);
  box-shadow: var(--shadow-xs);
  text-decoration: none;
}

.ocf-defis-poster:hover { text-decoration: none; border-color: var(--color-border-medium); }

.ocf-defis-poster-art {
  position: relative;
  height: 170px;
  overflow: hidden;
  background: var(--poster-bg);
}

.ocf-defis-poster-motif {
  position: absolute;
  right: -20px;
  top: -10px;
  font-size: 150px;
  color: var(--poster-motif);
  opacity: 0.6;
}

.ocf-defis-poster-tag {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 10px;
  border-radius: var(--border-radius-pill);
  background: #ffffff;
  color: #0f172a;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
}

.ocf-defis-poster-title {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 14px;
  font-size: 22px;
  line-height: 1.15;
  font-weight: 800;
  letter-spacing: -0.01em;
  color: var(--poster-fg);
}

.ocf-defis-poster-foot {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
  font-size: var(--font-size-control);
}

.ocf-defis-poster-meta { color: var(--color-text-muted); }
.ocf-defis-poster-cta { font-weight: var(--font-weight-bold); color: var(--color-link); }

.ocf-defis-how {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.ocf-defis-how-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.ocf-defis-how-item {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 24px;
  background: var(--color-bg-primary);
  border: var(--border-width-thin) solid var(--color-border-light);
  border-radius: var(--border-radius-lg);
  box-shadow: var(--shadow-xs);
}

.ocf-defis-how-n {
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

.ocf-defis-how-title {
  font-size: 19px;
  font-weight: var(--font-weight-bold);
  color: var(--color-text-primary);
}

.ocf-defis-how-text {
  font-size: var(--font-size-base);
  line-height: 1.55;
  color: var(--color-text-muted);
}

/* The trainers' band: the landing's gradient. */
.ocf-defis-trainers {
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

.ocf-defis-trainers-kicker {
  font-size: var(--font-size-control);
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.ocf-defis-trainers-title {
  max-width: 760px;
  font-size: var(--font-size-4xl);
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: -0.02em;
}

.ocf-defis-trainers-text {
  max-width: 640px;
  font-size: var(--font-size-lg);
  line-height: 1.55;
  color: #1e293b;
}

.ocf-defis-trainers-cta {
  margin-top: 8px;
  padding: 15px 26px;
  border-radius: var(--border-radius-pill);
  background: #0f172a;
  color: #ffffff;
  font-size: var(--font-size-md);
  font-weight: var(--font-weight-bold);
  text-decoration: none;
}

.ocf-defis-trainers-cta:hover { color: #ffffff; text-decoration: none; }

.ocf-defis-footer {
  margin: 0 -16px -16px;
  background: var(--color-bg-tertiary);
  border-top: var(--border-width-thin) solid var(--color-border-light);
}

.ocf-defis-footer-inner {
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

.ocf-defis-footer-inner a { color: var(--color-text-muted); }

.ocf-defis-footer-copy { margin-left: auto; }
/* A lucide icon here takes its size from the box's font-size. */
.ocf-defis-next-tile svg,
svg.ocf-defis-poster-motif {
  width: 1em;
  height: 1em;
}

</style>
