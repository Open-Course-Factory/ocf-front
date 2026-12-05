/**
 * A machine template as ocf-core's machine-templates entity returns it: the
 * machine a lab runs on, moved off the lab (ocf-core models.MachineTemplate).
 */

export type InstanceKind = 'container' | 'vm'
export type TemplateKind = 'server' | 'client' | 'router' | 'switch' | 'storage' | 'firewall'
export type DiskType = 'block' | 'filesystem'
export type PortRole = 'wan' | 'lan' | 'mgmt'
export type MachineDisplay = 'terminal' | 'desktop' | 'none'

export const TEMPLATE_KINDS: TemplateKind[] = ['server', 'client', 'router', 'switch', 'storage', 'firewall']

export interface TemplateDisk {
  name: string
  size_gb: number
  type: DiskType
  /** Mount path, for a filesystem disk. */
  path?: string
}

export interface TemplatePort {
  name: string
  role?: PortRole
}

export interface TemplateDistribution {
  instance_type: string
  os_type?: string
  priority?: number
}

export interface MachineTemplate {
  id?: string
  name: string
  title: string
  description?: string
  organization_id?: string | null
  created_by_id?: string
  is_public?: boolean
  kind: TemplateKind
  instance_kind: InstanceKind
  browser_ready: boolean
  ports: TemplatePort[]
  disks: TemplateDisk[]
  frozen_at?: string | null
  /** ocf-core's verdict on whether the caller may edit it. */
  can_manage?: boolean
  // Moved from the lab, same names as on Scenario.
  instance_type: string
  compatible_instance_types?: TemplateDistribution[]
  os_type?: string
  hostname?: string
  shell_prompt?: string
  session_user?: number | null
  required_features?: string
  build_features?: string
  setup_script?: string
  machine_display?: MachineDisplay
  machine_apps?: string
  machine_boot?: string
}

/** What the API names when a save would change labs that use the template. */
export interface TemplateInUse {
  labs: { id: string, title: string }[]
  other_count: number
}

/** How a save treats the labs that use the template. */
export type InUseSaveMode = 'freeze' | 'copy' | 'all'
