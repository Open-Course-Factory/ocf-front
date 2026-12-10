// The memory of this process's browser, every process of it: their PSS, in MiB.
import { readFileSync, readdirSync } from 'node:fs'

function childrenOf() {
  const children = new Map()
  for (const pid of readdirSync('/proc').filter(d => /^\d+$/.test(d))) {
    try {
      const parent = readFileSync(`/proc/${pid}/stat`, 'utf8').split(') ')[1].split(' ')[1]
      children.set(parent, [...children.get(parent) ?? [], pid])
    } catch { /* gone meanwhile */ }
  }
  return children
}

const pss = pid => {
  try { return Number(readFileSync(`/proc/${pid}/smaps_rollup`, 'utf8').match(/Pss:\s+(\d+)/)[1]) / 1024 } catch { return 0 }
}

export function memory() {
  const children = childrenOf()
  const total = pid => (children.get(pid) ?? []).reduce((sum, child) => sum + pss(child) + total(child), 0)
  return Math.round(total(String(process.pid)))
}
