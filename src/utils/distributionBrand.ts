/** A distribution's logo and brand colour, for the cards that offer it. */

// FontAwesome brand icons, matched on the distribution's name; a name without
// its own icon falls back to its package family, then to the Linux penguin.
const NAME_ICONS: Record<string, string> = {
  ubuntu: 'fab fa-ubuntu',
  debian: 'fab fa-debian',
  fedora: 'fab fa-fedora',
  redhat: 'fab fa-redhat',
  suse: 'fab fa-suse'
}
const OS_TYPE_ICONS: Record<string, string> = {
  rpm: 'fab fa-redhat'
}
const NAME_COLORS: Record<string, string> = {
  ubuntu: '#E95420',
  debian: '#A80030',
  fedora: '#51A2DA',
  redhat: '#EE0000',
  almalinux: '#0F4266',
  rocky: '#10B981',
  suse: '#73BA25',
  alpine: '#0D597F'
}

function matchName(table: Record<string, string>, name: string): string | undefined {
  const lower = name.toLowerCase()
  return Object.entries(table).find(([key]) => lower.includes(key))?.[1]
}

export function distributionIcon(distribution: { name: string, os_type?: string }): string {
  return matchName(NAME_ICONS, distribution.name) ?? OS_TYPE_ICONS[distribution.os_type ?? ''] ?? 'fab fa-linux'
}

export function distributionColor(distribution: { name: string }): string | undefined {
  return matchName(NAME_COLORS, distribution.name)
}
