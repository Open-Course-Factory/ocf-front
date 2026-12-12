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

/** A category of machine templates, managed by platform administrators (ocf-core MachineTemplateCategory). */
export interface MachineTemplateCategory {
  id: string
  /** The French name; an English interface shows name_en when there is one (categoryLabel). */
  name: string
  description?: string
  name_en?: string | null
  description_en?: string | null
  /** Lower comes first. */
  display_order: number
}

/** The category a template carries. */
export type CategoryRef = Pick<MachineTemplateCategory, 'id' | 'name' | 'name_en'>

export interface MachineTemplate {
  id?: string
  name: string
  title: string
  description?: string
  /** The category ocf-core answers with; a save sends category_id instead. */
  category?: CategoryRef | null
  /** null: none. */
  category_id?: string | null
  organization_id?: string | null
  is_public?: boolean
  kind: TemplateKind
  instance_kind: InstanceKind
  browser_ready: boolean
  /** Why its machine cannot run in the browser, as ocf-core judges it: '', 'browser_image' or 'browser_vm_or_disks'. Read only. */
  browser_refusal?: string
  ports: TemplatePort[]
  disks: TemplateDisk[]
  frozen_at?: string | null
  /** A lab's own implicit template, made for that lab alone. */
  lab_owned?: boolean
  /** How many live labs run on it (archived ones included); 0 is an unused template. */
  used_by_labs?: number
  /** When the latest run of a lab on it started; null when none ever ran. */
  last_used_at?: string | null
  /** ocf-core's verdict on whether the caller may edit it. */
  can_manage?: boolean
  /** Whether the caller may save with mode all; absent from an older ocf-core, read as yes. */
  can_apply_to_all?: boolean
  // Moved from the lab, same names as on Scenario.
  instance_type: string
  compatible_instance_types?: TemplateDistribution[]
  /** The image the template runs, as ocf-core reads it; absent when it cannot tell. */
  distribution?: string
  os_type?: string
  hostname?: string
  shell_prompt?: string
  required_features?: string
  setup_script?: string
  machine_display?: MachineDisplay
  machine_apps?: string
  machine_boot?: string
  /** Each terminal server builds the recipe ahead of the runs. */
  prebuild?: boolean
  /** Each terminal server's build, with prebuild on. */
  builds?: TemplateBuild[]
}

export type TemplateBuildStatus = 'building' | 'ready' | 'error' | 'unsupported'

/** One terminal server's build of a template (ocf-core TemplateBuildOutput). */
export interface TemplateBuild {
  backend: string
  status: TemplateBuildStatus
  message?: string
  /** The end of what the setup script printed: GET /machine-templates/:id/builds only. */
  output?: string
}

/**
 * The labs a save would change: those the author can see, and how many others
 * (ocf-core's MachineTemplateUsage, also the details of an edit's 409).
 */
export interface TemplateInUse {
  labs: { id: string, name?: string, title: string }[]
  other_count: number
}

/** What an edit does to the labs that use the template (PATCH `mode`). */
export type TemplateEditMode = 'freeze' | 'all'

/** The author's answer to the in-use warning: an edit mode, or a new template. */
export type InUseSaveMode = TemplateEditMode | 'copy'

/**
 * What a start of a template would be (ocf-core MachineTemplateStartOption,
 * GET /machine-templates/start-options): the size it resolves, and whether a
 * start would be allowed, with the reason it would be refused.
 */
export interface MachineTemplateStartOption {
  template_id: string
  size_key: string
  size: { name: string, cpu_mcpu: number, memory: string }
  allowed: boolean
  reason?: string
  features: { key: string, allowed: boolean, reason?: string }[]
}
