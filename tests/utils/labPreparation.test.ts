import { describe, it, expect } from 'vitest'
import { machineColor, machineTextColor } from '../../src/utils/labNetwork'
import { formatClock, formatEstimate, estimateKind, partTone, preparationOutcome, preparationParts, launchParts, relaunchParts, type LabPartState, type LabPreparationPart, type PreparedRun } from '../../src/utils/labPreparation'

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [12, '0:12'],
    [75, '1:15'],
    [600, '10:00'],
    [-4, '0:00']
  ])('%i s reads "%s"', (seconds, expected) => {
    expect(formatClock(seconds)).toBe(expected)
  })
})

describe('formatEstimate', () => {
  it.each([
    [28, 'fr', '30 s'],
    [42, 'en', '40 s'],
    [118, 'fr', '2 min'],
    [150, 'fr', '2 min 30'],
    [150, 'en', '2 min 30 s'],
    [3, 'fr', '5 s']
  ])('%i s in %s is "%s"', (seconds, locale, expected) => {
    expect(formatEstimate(seconds as number, locale as string)).toBe(expected)
  })
})

describe('estimateKind', () => {
  it('says nothing about time on a lab with no history', () => {
    expect(estimateKind(null, 20)).toBe('none')
  })
  it('gives the usual time while the wait is within it', () => {
    expect(estimateKind(30, 18)).toBe('usual')
  })
  it('says it takes longer than usual once the wait is well past the estimate', () => {
    expect(estimateKind(30, 31)).toBe('usual')
    expect(estimateKind(30, 50)).toBe('longer')
  })
})

describe('partTone', () => {
  it.each([
    ['waiting', 'waiting'],
    ['starting', 'running'],
    ['loading', 'running'],
    ['plugging', 'running'],
    ['setup', 'running'],
    ['copied', 'done'],
    ['ready', 'done'],
    ['failed', 'failed']
  ])('%s is %s', (state, tone) => {
    expect(partTone(state as never)).toBe(tone)
  })
})

describe('preparationOutcome', () => {
  const part = (state: LabPartState) => ({ state })
  it('is ready once every part is done', () => {
    expect(preparationOutcome([part('ready'), part('copied')])).toBe('ready')
  })
  it('is failed as soon as one part failed', () => {
    expect(preparationOutcome([part('ready'), part('failed'), part('setup')])).toBe('failed')
  })
  it('is preparing otherwise, and while there are no parts yet', () => {
    expect(preparationOutcome([part('ready'), part('setup')])).toBe('preparing')
    expect(preparationOutcome([])).toBe('preparing')
  })
})

describe('preparationParts', () => {
  const sw = (name: string, kind = 'lab') => ({ name, kind, x: 0, y: 0 })
  // Core lists the main machine, then the others by name; the lab, in its order.
  const lab = (console?: string) => ({
    allow_rewiring: false,
    machines: [
      { name: 'poste', order: 0, terminal_session_id: 't-poste' },
      { name: 'routeur', order: 1, terminal_session_id: 't-routeur' },
      { name: 'fichiers', order: 2, terminal_session_id: 't-fichiers' }
    ].map(m => ({ ...m, kind: 'server', x: 0, y: 0, ...(console ? { console: { kind: console } } : {}) })),
    switches: [sw('lan-a'), sw('sortie', 'internet'), sw('lan-b')],
    cables: [
      { machine: 'poste', port: 'eth0', switch: 'lan-a' },
      { machine: 'poste', port: 'eth1', switch: 'sortie' },
      { machine: 'routeur', port: 'eth0', switch: 'lan-a' },
      { machine: 'routeur', port: 'eth1', switch: 'lan-b' }
    ]
  })
  type States = Record<string, string | undefined>
  const run = (states: States, over: object = {}) => ({
    status: 'provisioning', lab: lab(),
    preparation: { elapsed_seconds: 5, machines: ['poste', 'fichiers', 'routeur'].map(name => ({ name, terminal_session_id: `t-${name}`, state: states[name] })) },
    ...over
  }) as unknown as PreparedRun
  const nothing = { linuxMB: 0, machines: {} }
  const brief = (parts: LabPreparationPart[]) => parts.map(p => `${p.kind === 'machine' ? p.name : p.kind} ${p.state}`)

  it('follows core on a server, in the lab\'s order, its switches there from the start', () => {
    const parts = preparationParts(run({ poste: 'setup', routeur: 'copied' }), nothing)
    expect(brief(parts)).toEqual(['network ready', 'poste setup', 'routeur copied', 'fichiers starting'])
    expect(parts[0]).toMatchObject({ switches: ['lan-a', 'lan-b'] })
  })

  // ocf-core gives the author's colour on the card, then in the run's lab only.
  it('keeps the colour an author chose from the launcher to the run, and when it is launched again', () => {
    const coral = { color: machineColor({ order: 0, color: 'coral' }), textColor: machineTextColor({ order: 0, color: 'coral' }) }
    const routeurOf = (parts: object[]) => parts.find(part => (part as { name?: string }).name === 'routeur')
    const open = run({})
    const colored = { ...open, lab: { ...open.lab!, machines: open.lab!.machines.map(m => (m.name === 'routeur' ? { ...m, color: 'coral' } : m)) } }
    expect(routeurOf(launchParts({ machines: [{ name: 'poste' }, { name: 'routeur', order: 1, color: 'coral' }] }, false))).toMatchObject(coral)
    expect(routeurOf(preparationParts(colored, nothing))).toMatchObject(coral)
    expect(routeurOf(relaunchParts(colored))).toMatchObject(coral)
  })

  it('has no network line without a switch between machines', () => {
    const alone = { ...lab(), switches: [sw('sortie', 'internet')] }
    expect(brief(preparationParts(run({}, { lab: alone }), nothing))[0]).toBe('poste starting')
  })

  it('names a machine alone after its host, and leaves it unnamed without one', () => {
    const lone = (hostname?: string) => preparationParts(run({}, {
      lab: undefined, hostname, terminal_session_id: 't', preparation: { elapsed_seconds: 1, machines: [{ terminal_session_id: 't', state: 'setup' }] }
    }), nothing)
    expect(brief(lone('debian'))).toEqual(['debian setup'])
    expect(lone()[0]).toMatchObject({ name: undefined, state: 'setup' })
  })

  it('shows Linux loading, then each machine the page boots, until core takes over', () => {
    const inPage = { lab: lab('in_page') }
    expect(brief(preparationParts(run({}, inPage), { linuxMB: 8, machines: { 't-poste': 'waiting' } })))
      .toEqual(['system loading', 'network starting', 'poste waiting', 'routeur waiting', 'fichiers waiting'])
    expect(brief(preparationParts(run({}, inPage), { linuxMB: 13, machines: { 't-poste': 'plugging', 't-routeur': 'starting', 't-fichiers': 'plugging' } })))
      .toEqual(['system ready', 'network starting', 'poste plugging', 'routeur starting', 'fichiers starting'])
    expect(brief(preparationParts(run({ poste: 'setup' }, inPage), { linuxMB: 13, machines: { 't-poste': 'booted', 't-routeur': 'booted', 't-fichiers': 'booted' } })))
      .toEqual(['system ready', 'network ready', 'poste setup', 'routeur plugging', 'fichiers starting'])
  })

  it('keeps no machine waiting for a Linux already loaded', () => {
    const parts = preparationParts(run({}, { lab: lab('in_page') }), { linuxMB: 13, machines: { 't-poste': 'starting' } })
    expect(brief(parts)).toEqual(['system ready', 'network starting', 'poste starting', 'routeur starting', 'fichiers starting'])
  })

  it('plugs a machine into its lab switches only', () => {
    const parts = preparationParts(run({}, { lab: lab('in_page') }), { linuxMB: 13, machines: { 't-poste': 'plugging' } })
    expect(parts.find(p => p.kind === 'machine' && p.name === 'poste')).toMatchObject({ switches: ['lan-a'] })
  })

  it('follows the page, not core, on a machine a reload emptied', () => {
    const parts = preparationParts(run({ poste: 'ready' }, { lab: lab('in_page') }), { linuxMB: 13, machines: { 't-poste': 'starting' } })
    expect(brief(parts)).toContain('poste starting')
  })

  it('promises no loading of Linux for desktops, which load their own out of the page\'s sight', () => {
    expect(brief(preparationParts(run({}, { lab: lab('in_page_desktop') }), nothing)))
      .toEqual(['network starting', 'poste starting', 'routeur starting', 'fichiers starting'])
  })

  it('names the machine that failed, and says the others stopped with it', () => {
    const closed = { status: 'setup_failed', lab: lab('in_page') }
    expect(brief(preparationParts(run({ poste: 'ready', routeur: 'failed', fichiers: 'setup' }, closed), nothing)))
      .toEqual(['system ready', 'network ready', 'poste ready', 'routeur failed', 'fichiers stopped'])
  })

  it('offers no Retry on a rebuild: the run is not closed, and a new launch would lose its progress', () => {
    expect(brief(preparationParts(run({ routeur: 'failed' }, { provisioning_phase: 'replay' }), nothing))).toContain('routeur stopped')
    expect(brief(preparationParts(run({ routeur: 'failed' }, { provisioning_phase: 'setup_script' }), nothing))).toContain('routeur failed')
  })

  it('fails the machines left unfinished when core closed the run without naming one', () => {
    const closed = { status: 'setup_failed' }
    expect(brief(preparationParts(run({ poste: 'ready', routeur: 'setup' }, closed), nothing)))
      .toEqual(['network ready', 'poste ready', 'routeur failed', 'fichiers failed'])
    expect(brief(preparationParts(run({ poste: 'ready', routeur: 'ready', fichiers: 'ready' }, closed), nothing)))
      .toEqual(['network ready', 'poste failed', 'routeur ready', 'fichiers ready'])
  })
})

describe('launchParts', () => {
  const card = { usual_seconds: 40, machines: [{ name: 'poste' }, { name: 'routeur', order: 3 }], switches: ['lan-a'] }

  it('shows what a server is about to create, each machine in its colour on the run page', () => {
    expect(launchParts(card, false)).toEqual([
      { kind: 'network', switches: ['lan-a'], state: 'starting' },
      { kind: 'machine', name: 'poste', color: machineColor({ order: 0 }), textColor: machineTextColor({ order: 0 }), state: 'starting' },
      { kind: 'machine', name: 'routeur', color: machineColor({ order: 3 }), textColor: machineTextColor({ order: 3 }), state: 'starting' }
    ])
  })

  it('puts Linux first for machines the page will boot, which wait for it, but not desktops', () => {
    const machines = [{ name: 'poste' }, { name: 'bureau', desktop: true }]
    expect(launchParts({ machines }, true)).toMatchObject([{ kind: 'system', state: 'loading', loadedMB: 0 }, { name: 'poste', state: 'waiting' }, { name: 'bureau', state: 'starting' }])
    expect(launchParts({ machines: [{ desktop: true }] }, true)).toMatchObject([{ kind: 'machine', state: 'starting' }])
  })
})
