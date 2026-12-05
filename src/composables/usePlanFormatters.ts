/**
 * Shared formatting for subscription-plan display (billing interval + the
 * typed-field pricing bullets). Single source of truth so the plans page, the
 * checkout wizard, and any future plan surface render these identically.
 */

import { useI18n } from 'vue-i18n'
import { formatBudgetAsSizes, CANONICAL_SIZE_CATALOG } from '../utils/quotaFormatters'

// Bilingual labels for the typed-field pricing bullets. `{n}` is interpolated
// with the relevant numeric value. Kept as a local dict (not vue-i18n keys) so
// callers get the copy without registering global i18n messages — mirrors the
// featureLabels pattern above.
const bulletLabels = {
  noSizeFits: { en: 'No machine size fits this capacity', fr: 'Aucune taille de machine ne tient dans cette capacité' },
  sessionDurationHours: { en: 'Sessions up to {n} h', fr: 'Sessions jusqu\'à {n} h' },
  sessionDurationMinutes: { en: 'Sessions up to {n} min', fr: 'Sessions jusqu\'à {n} min' },
  networkAccess: { en: 'Internet access', fr: 'Accès à Internet' },
  persistentMachine: {
    en: 'Persistent machines — your work is kept between sessions ({n} GB)',
    fr: 'Machines persistantes — votre travail est conservé entre les sessions ({n} Go)',
  },
  commandHistory: { en: 'Command history: {n} days', fr: 'Historique des commandes : {n} jours' },
  sessionSupervision: { en: 'Session supervision (trainer)', fr: 'Supervision des sessions (formateur)' },
  machineTemplates: { en: 'Machine templates', fr: 'Templates de machines' },
  machinesPerLab: { en: 'Up to {n} machines per lab', fr: 'Jusqu\'à {n} machines par lab' },
  oneMachinePerLab: { en: '1 machine per lab', fr: '1 machine par lab' },
  portExposure: { en: 'Publish a port of your session at a public URL ({n} min per URL)', fr: 'Publication d’un port de votre session sur une URL publique ({n} min par URL)' },
}

/** Typed plan fields read by {@link derivePlanBullets}. */
interface PlanBulletFields {
  max_cpu?: number
  max_memory_mb?: number
  max_session_duration_minutes?: number
  network_access_enabled?: boolean
  data_persistence_enabled?: boolean
  data_persistence_gb?: number
  command_history_retention_days?: number
  session_supervision_enabled?: boolean
  port_exposure_enabled?: boolean
  port_exposure_ttl_minutes?: number
  machine_templates_enabled?: boolean
  /** Absent from an ocf-core without multi-machine labs: no bullet then. */
  max_machines_per_lab?: number
}

export function usePlanFormatters() {
  const { locale } = useI18n()

  function label(entry: { en: string; fr: string }, n?: number): string {
    const text = locale.value === 'fr' ? entry.fr : entry.en
    return n === undefined ? text : text.replace('{n}', String(n))
  }

  /**
   * Build the ordered customer-facing pricing bullets for a plan from its
   * TYPED columns only (never `features[]`). Order:
   *   1. capacity/budget (always) — size summary, or "no size fits" when nothing fits
   *   2. session duration    (iff max_session_duration_minutes > 0) — hours when whole
   *   3. internet access     (iff network_access_enabled)
   *   4. persistent machines (iff data_persistence_enabled) — embeds the GB value
   *   5. command history      (iff command_history_retention_days > 0) — embeds days
   *   6. session supervision (iff session_supervision_enabled)
   *   7. public port exposure (iff port_exposure_enabled)
   *   8. machine templates   (iff machine_templates_enabled)
   *   9. machines per lab    (iff max_machines_per_lab > 0)
   */
  function derivePlanBullets(plan: PlanBulletFields): string[] {
    const bullets: string[] = []

    const joiner = locale.value === 'fr' ? 'OU' : 'OR'
    const sizes = formatBudgetAsSizes(plan, CANONICAL_SIZE_CATALOG, joiner)
    bullets.push(sizes || label(bulletLabels.noSizeFits))

    // Hours read better than minutes at the durations we actually sell: 480 is
    // eight hours, and nobody thinks in minutes above about an hour. Fall back to
    // minutes when the value does not divide evenly, rather than showing "1.5 h".
    const durationMinutes = plan.max_session_duration_minutes ?? 0
    if (durationMinutes > 0) {
      if (durationMinutes >= 60 && durationMinutes % 60 === 0) {
        bullets.push(label(bulletLabels.sessionDurationHours, durationMinutes / 60))
      } else {
        bullets.push(label(bulletLabels.sessionDurationMinutes, durationMinutes))
      }
    }
    if (plan.network_access_enabled === true) {
      bullets.push(label(bulletLabels.networkAccess))
    }
    if (plan.data_persistence_enabled === true) {
      // The storage is the mechanism; what the customer buys is a machine that
      // survives logging out. Say that, with the quota in support of it.
      bullets.push(label(bulletLabels.persistentMachine, plan.data_persistence_gb ?? 0))
    }
    if ((plan.command_history_retention_days ?? 0) > 0) {
      bullets.push(label(bulletLabels.commandHistory, plan.command_history_retention_days))
    }
    if (plan.session_supervision_enabled === true) {
      bullets.push(label(bulletLabels.sessionSupervision))
    }
    if (plan.port_exposure_enabled === true) {
      bullets.push(label(bulletLabels.portExposure, plan.port_exposure_ttl_minutes || 60))
    }
    bullets.push(...labBullets(plan))

    return bullets
  }

  /** What a plan gives lab authors: templates, and machines per lab. Also on "My subscription". */
  function labBullets(plan: PlanBulletFields): string[] {
    const bullets: string[] = []
    if (plan.machine_templates_enabled === true) {
      bullets.push(label(bulletLabels.machineTemplates))
    }
    const machinesPerLab = plan.max_machines_per_lab ?? 0
    if (machinesPerLab === 1) bullets.push(label(bulletLabels.oneMachinePerLab))
    else if (machinesPerLab > 1) bullets.push(label(bulletLabels.machinesPerLab, machinesPerLab))
    return bullets
  }

  function formatBillingInterval(interval: string | undefined): string {
    if (locale.value === 'fr') {
      return interval === 'year' ? 'an' : 'mois'
    }
    return interval === 'year' ? 'year' : 'month'
  }

  return { formatBillingInterval, derivePlanBullets, labBullets }
}
