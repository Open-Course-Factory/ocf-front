/** A distribution's logo and brand colour, for the cards that offer it. */

// FontAwesome brand icons, matched on the distribution's name; a name without
// its own icon gets the Linux penguin in its brand colour. Never another
// vendor's logo: Rocky Linux and AlmaLinux are not Red Hat.
const NAME_ICONS: Record<string, string> = {
  ubuntu: 'fab fa-ubuntu',
  debian: 'fab fa-debian',
  fedora: 'fab fa-fedora',
  redhat: 'fab fa-redhat',
  centos: 'fab fa-centos',
  suse: 'fab fa-suse',
  arch: 'fab fa-arch-linux'
}
const NAME_COLORS: Record<string, string> = {
  ubuntu: '#E95420',
  debian: '#A80030',
  fedora: '#51A2DA',
  redhat: '#EE0000',
  almalinux: '#0F4266',
  rocky: '#10B981',
  suse: '#73BA25',
  alpine: '#0D597F',
  arch: '#1793D1',
  kali: '#367BF0',
  nixos: '#5277C3'
}

function matchName(table: Record<string, string>, name: string): string | undefined {
  const lower = name.toLowerCase()
  return Object.entries(table).find(([key]) => lower.includes(key))?.[1]
}

export function distributionIcon(distribution: { name: string }): string {
  return matchName(NAME_ICONS, distribution.name) ?? 'fab fa-linux'
}

export function distributionColor(distribution: { name: string }): string | undefined {
  return matchName(NAME_COLORS, distribution.name)
}
