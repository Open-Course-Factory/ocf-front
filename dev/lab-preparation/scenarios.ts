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
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'setup', installer: 'apk', elapsedSeconds: 12 },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'copied', preinstalled: 'FRR' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'copied', preinstalled: 'Samba' }
    ]
  },
  // A browser run on the learner's first visit: the system is downloading.
  'browser-first': {
    labTitle: title, elapsedSeconds: 24, estimateSeconds: 150,
    parts: [
      { kind: 'system', state: 'downloading', progress: { done: 40, total: 92 }, elapsedSeconds: 21 },
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'starting', elapsedSeconds: 3 },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'waiting' },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'waiting' }
    ]
  },
  // The same browser run later: tools being added, a machine plugging in.
  'browser-mid': {
    labTitle: title, elapsedSeconds: 71, estimateSeconds: 150,
    parts: [
      { kind: 'system', state: 'ready' },
      { kind: 'network', state: 'ready', switches: lan },
      { kind: 'machine', name: 'poste', color: machineColor(0), state: 'setup', installer: 'apt', elapsedSeconds: 31 },
      { kind: 'machine', name: 'routeur', color: machineColor(1), state: 'plugging', switches: lan, elapsedSeconds: 2 },
      { kind: 'machine', name: 'fichiers', color: machineColor(2), state: 'layers', progress: { done: 1, total: 2 }, elapsedSeconds: 6 }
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
      { kind: 'machine', name: 'debian', color: machineColor(0), state: 'setup', installer: 'apt', elapsedSeconds: 20 }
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
