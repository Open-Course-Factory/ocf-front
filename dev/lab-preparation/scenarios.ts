import type { LabPreparation } from '../../src/utils/labPreparation'
import { machineColor } from '../../src/utils/labNetwork'

const title = 'Relier deux réseaux avec un routeur'
const lan = ['lan-a', 'lan-b']

export const scenarios: Record<string, LabPreparation> = {
  // An Incus run midway: one machine runs its setup, two were copied.
  incus: {
    labTitle: title, elapsedSeconds: 18, estimateSeconds: 30,
    parts: [
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'setup', elapsedSeconds: 12 },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'copied', preinstalled: 'FRR' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'copied', preinstalled: 'Samba' }
    ]
  },
  // A browser run at its start: every machine waits for the one Linux kernel.
  'browser-first': {
    labTitle: title, elapsedSeconds: 3, estimateSeconds: 150,
    parts: [
      { kind: 'system', state: 'loading', loadedMB: 8, elapsedSeconds: 2 },
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'waiting' },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'waiting' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'waiting' }
    ]
  },
  // Where a browser run spends nearly all its time: the machines, booted side
  // by side, each run their setup.
  'browser-setup': {
    labTitle: title, elapsedSeconds: 96, estimateSeconds: 150,
    parts: [
      { kind: 'system', state: 'ready' },
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'ready' },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'setup', elapsedSeconds: 81 },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'setup', elapsedSeconds: 79 }
    ]
  },
  failed: {
    labTitle: title, elapsedSeconds: 52, estimateSeconds: 30,
    parts: [
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'ready' },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'failed', failure: 'setup_failed' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'copied', preinstalled: 'Samba' }
    ]
  },
  single: {
    labTitle: 'Gérer les utilisateurs et les groupes', elapsedSeconds: 25, estimateSeconds: 45,
    parts: [
      { kind: 'machine', name: 'debian', color: machineColor(0), state: 'setup', elapsedSeconds: 20 }
    ]
  },
  ready: {
    labTitle: title, elapsedSeconds: 34, estimateSeconds: 30,
    parts: [
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'ready' },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'copied', preinstalled: 'FRR' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'copied', preinstalled: 'Samba' }
    ]
  }
}
