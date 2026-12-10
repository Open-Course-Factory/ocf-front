// Dev harness, not product code: nothing in src/ imports it and the build leaves it out.
// Boots a lab run of several machines in this page through the product's own code
// (localMachine, labinuxLab), with no ocf-core: the agent's WebSocket is replaced by
// one this page drives, sending the requests ocf-core would. Driven by run.mjs.
import { setConsoleUser, setMachineRun, startLocalAgent } from '../../src/services/domain/terminal/localMachine'
import type { LabNicSpec } from '../../src/services/domain/terminal/labinuxLab'

type Reply = Record<string, unknown>
const pending = new Map<number, (r: Reply) => void>()
let agent: FakeAgentSocket | null = null
let nextId = 1

// What the agent sees of ocf-core: a socket that opens, takes replies, and
// hands it the requests this page makes.
class FakeAgentSocket {
  static OPEN = 1
  readyState = 0
  onopen: (() => void) | null = null
  onmessage: ((e: { data: string }) => void) | null = null
  onclose: ((e: { code: number }) => void) | null = null
  constructor(public url: string) {
    agent = this
    setTimeout(() => { this.readyState = 1; this.onopen?.() }, 0)
  }
  send(data: string) {
    const reply = JSON.parse(data)
    if (typeof reply.id === 'number') pending.get(reply.id)?.(reply)
  }
  close() { this.readyState = 3 }
}
Object.assign(window, { WebSocket: FakeAgentSocket })

function ask(request: Record<string, unknown>): Promise<Reply> {
  const id = nextId++
  return new Promise(resolve => {
    pending.set(id, resolve)
    agent!.onmessage?.({ data: JSON.stringify({ id, ...request }) })
  })
}

interface HarnessMachine { name: string, terminal: string, memoryMiB: number, nics: LabNicSpec[], internetPort?: string }

async function boot(run: string, machines: HarnessMachine[]) {
  const t0 = performance.now()
  for (const m of machines) {
    setConsoleUser(m.terminal, undefined)
    void setMachineRun(m.terminal, { apps: null, memoryMiB: m.memoryMiB, lab: { run, name: m.name, layers: ['network'], nics: m.nics, internetPort: m.internetPort } })
  }
  const ended = new Promise<string>(resolve => {
    startLocalAgent(run, machines[0].terminal, 'tok', (why, detail) => resolve(`${why}: ${detail ?? ''}`))
  })
  // The agent connects once every machine of the run has booted and is wired.
  await Promise.race([
    new Promise<void>(resolve => { const wait = () => (agent?.readyState === 1 ? resolve() : setTimeout(wait, 50)); wait() }),
    ended.then(why => { throw new Error(why) })
  ])
  return { bootMs: Math.round(performance.now() - t0) }
}

const exec = (machine: string, cmd: string, timeout = 30) => ask({ op: 'exec', machine, command: ['sh', '-c', cmd], timeout })
const setPort = (machine: string, port: string, connected: boolean) => ask({ op: 'set_port', machine, port, connected })

Object.assign(window, { lab: { boot, exec, setPort } })
document.body.textContent = `isolated=${crossOriginIsolated}`
