/** What a list of machines says about each: the same words on every page. */
import { useFormatters } from './useFormatters'
import { useTranslations } from './useTranslations'
import type { Distribution } from '../types/terminal'
import { sizeSummary } from '../utils/labNetwork'
import { getEffectiveSessionState, sessionHasNetwork } from '../utils/sessionState'

/** A row of GET /terminals/user-sessions. */
export interface MachineSession {
  id?: string
  session_id: string
  user_id?: string
  name?: string
  state?: string
  runtime?: 'incus' | 'local'
  expires_at?: string
  /** When a paused machine is deleted for good. */
  idle_until?: string
  created_at?: string
  instance_type?: string
  machine_size?: string
  persistence_mode?: string
  composed_features?: string
  network_disabled?: boolean
  organization_id?: string
  lab_run_id?: string
  lab_machine?: string
  lab_title?: string
}
/** A list entry: one machine, or a lab run with all of its machines. */
export type Machine = MachineSession & { lab_terminals?: MachineSession[] }

export const isPersistent = (machine: Machine) => machine.persistence_mode === 'persistent'

const MINUTE_MS = 60_000

export function useMachineDetails() {
  const { t } = useTranslations({
    en: {
      machineDetails: {
        machineCount: '{n} machines',
        erasedOn: 'erased on {date}',
        pausedOn: 'paused on {date}',
        workKept: 'work kept',
        deletedIn: 'work kept, deleted in {duration}',
        deletedSoon: 'about to be deleted',
        startedOn: 'started on {date}',
        internet: 'internet',
        days: '{d} d {h} h',
        hours: '{h} h {m} min',
        minutes: '{m} min'
      }
    },
    fr: {
      machineDetails: {
        machineCount: '{n} machines',
        erasedOn: 'effacée le {date}',
        pausedOn: 'mise en pause le {date}',
        workKept: 'travail conservé',
        deletedIn: 'travail conservé, supprimée dans {duration}',
        deletedSoon: 'bientôt supprimée',
        startedOn: 'démarrée le {date}',
        internet: 'internet',
        days: '{d} j {h} h',
        hours: '{h} h {m} min',
        minutes: '{m} min'
      }
    }
  })
  const { formatDateTime } = useFormatters()
  const dateOf = (date: string) => formatDateTime(date, '', { dateStyle: 'short', timeStyle: 'short' })

  function duration(ms: number): string {
    const minutes = Math.floor(ms / MINUTE_MS)
    const hours = Math.floor(minutes / 60)
    if (hours >= 24) return t('machineDetails.days', { d: Math.floor(hours / 24), h: hours % 24 })
    if (hours) return t('machineDetails.hours', { h: hours, m: minutes % 60 })
    return t('machineDetails.minutes', { m: minutes })
  }

  // The system, or how many machines a lab has: its main one does not speak
  // for the others.
  function systemOf(machine: Machine, distributions: Distribution[]): string | undefined {
    if (machine.lab_terminals) return t('machineDetails.machineCount', { n: machine.lab_terminals.length })
    return distributions.find(d => d.prefix === machine.instance_type)?.name ?? machine.instance_type
  }

  function sizeOf(machine: Machine): string | undefined {
    if (machine.lab_terminals) return sizeSummary(machine.lab_terminals.map(terminal => terminal.machine_size))
    return machine.machine_size?.toUpperCase()
  }

  // The date of a machine that is up means two things: an ephemeral one is
  // erased then, a persistent one only goes to sleep. Once it is over, the
  // date is history.
  function endOf(machine: Machine): string {
    const state = getEffectiveSessionState(machine)
    if (state === 'running' && machine.expires_at) {
      return t(isPersistent(machine) ? 'machineDetails.pausedOn' : 'machineDetails.erasedOn', { date: dateOf(machine.expires_at) })
    }
    if (state !== 'stopped') return ''
    if (!machine.idle_until) return t('machineDetails.workKept')
    const left = new Date(machine.idle_until).getTime() - Date.now()
    return left < MINUTE_MS ? t('machineDetails.deletedSoon') : t('machineDetails.deletedIn', { duration: duration(left) })
  }

  const join = (parts: (string | undefined)[]) => parts.filter(Boolean).join(' · ')

  return {
    /** The system, the size and when it ends. */
    details: (machine: Machine, distributions: Distribution[]) =>
      join([systemOf(machine, distributions), sizeOf(machine), endOf(machine)]),
    /** The same, with its internet access and when it started. */
    fullDetails: (machine: Machine, distributions: Distribution[]) => join([
      systemOf(machine, distributions),
      sizeOf(machine),
      sessionHasNetwork(machine) ? t('machineDetails.internet') : undefined,
      machine.created_at && t('machineDetails.startedOn', { date: dateOf(machine.created_at) }),
      endOf(machine)
    ])
  }
}
