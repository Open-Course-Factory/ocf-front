/**
 * How far this page is in booting the machines of a run in the learner's
 * browser: the boot code writes it, the preparation screen reads it.
 */
import { reactive } from 'vue'
import type { BootProgress, DownloadProgress } from 'unkernel'

/** waiting: for Linux to load; booted: ocf-core builds the lab on it from here. */
export type PageMachineState = 'waiting' | 'starting' | 'plugging' | 'booted'

export interface PageBoot {
  /** The MB of the Linux kernel read so far, unpacked. */
  linuxMB: number
  /** By terminal. */
  machines: Record<string, PageMachineState>
}

export const pageBoot: PageBoot = reactive({ linuxMB: 0, machines: {} })

export function linuxRead(progress: DownloadProgress) {
  pageBoot.linuxMB = Math.round(progress.loaded / 1e6)
}

/** unkernel's progress on a machine that loads Linux itself. */
export function followBoot(terminal: string): (progress: BootProgress) => void {
  return progress => {
    if (progress.stage === 'download') linuxRead(progress)
    else if (progress.stage === 'compiled') pageBoot.machines[terminal] = 'starting'
  }
}
