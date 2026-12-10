import type { ConsoleRoute, RunCapabilities, RunDescriptor, RunDescriptorFields, RunRuntime } from '../../../types/runRuntime'
import { isLocalSessionId } from './localSessionId'

// What each runtime can do when a response does not say: a copy of ocf-core's
// ServerCapabilities(false) and BrowserCapabilities() (terminalTrainer/models/
// runtime.go). Change both sides together.
const CAPABILITIES: Record<RunRuntime, RunCapabilities> = {
  incus: {
    supervision: true, command_history: true, exposed_ports: true, rewiring: true,
    packet_capture: false, persistence: true, needs_device_fit: false
  },
  local: {
    supervision: false, command_history: false, exposed_ports: false, rewiring: false,
    packet_capture: false, persistence: false, needs_device_fit: true
  }
}

function consoleRouteOf(runtime: RunRuntime, sessionId: string): ConsoleRoute {
  return runtime === 'local' ? { kind: 'in_page' } : { kind: 'proxied', url: `/api/v1/terminals/${sessionId}/console` }
}

/**
 * The run of sessionId as ocf-core describes it in sent. The one place that
 * falls back to the session id's prefix, for a response without the
 * descriptor (an older ocf-core, demo mode). An empty runtime means none was
 * sent: ocf-core's fields are not omitempty, so a response that did not fill
 * them carries "" and every capability false.
 */
export function describeRun(sessionId: string | null | undefined, sent?: RunDescriptorFields | null): RunDescriptor {
  const id = sessionId ?? ''
  const runtime: RunRuntime = sent?.runtime || (isLocalSessionId(id) ? 'local' : 'incus')
  return {
    runtime,
    capabilities: (sent?.runtime && sent.capabilities) || CAPABILITIES[runtime],
    console: sent?.console ?? consoleRouteOf(runtime, id)
  }
}
