/**
 * What runs a run's machines, as ocf-core describes it (terminalTrainer/dto/
 * runtimeDto.go). The page reads the capabilities and the console route,
 * never the runtime's name, to decide what to show or do.
 */

/** "incus" for tt-backend's servers, "local" for the learner's browser. */
export type RunRuntime = 'incus' | 'local'

export interface RunCapabilities {
  supervision: boolean
  command_history: boolean
  exposed_ports: boolean
  /** The runtime can cut and restore a cable at all. */
  rewiring: boolean
  packet_capture: boolean
  /** Stop and resume. */
  persistence: boolean
  /** The learner's device must have room for the machine. */
  needs_device_fit: boolean
}

/**
 * How the page reaches a machine's console: through ocf-core's proxy at url,
 * or in the page that runs the machine, as a terminal or as a desktop.
 */
export type ConsoleRoute = { kind: 'proxied', url: string } | { kind: 'in_page' } | { kind: 'in_page_desktop' }

/** The fields a response carries; an older ocf-core leaves them out. */
export interface RunDescriptorFields {
  runtime?: RunRuntime | ''
  capabilities?: RunCapabilities
  console?: ConsoleRoute
}

export interface RunDescriptor {
  runtime: RunRuntime
  capabilities: RunCapabilities
  console: ConsoleRoute
}

/** What a page says above a run's steps: a challenge's headline, its promise, and its whole alert. */
export interface RunHeadline {
  title: string
  minutes: number
  hook: string
  /** Markdown, folded under the hook. */
  alert?: string
}
