/** The logo each system of the staging catalogue is drawn with. */
import { describe, it, expect } from 'vitest'
import { distributionIcon } from '../../src/utils/distributionBrand'

describe('distributionIcon', () => {
  it('draws a system by its own logo when FontAwesome has one, else by the Linux penguin', () => {
    const icons = ['Alpine 3.22', 'Debian 13', 'Ubuntu 24.04 LTS', 'Rocky Linux 9', 'AlmaLinux 9', 'Arch Linux', 'Kali Linux', 'NixOS 26.05']
      .map(name => distributionIcon({ name }))

    expect(icons).toEqual(['fab fa-linux', 'fab fa-debian', 'fab fa-ubuntu', 'fab fa-linux', 'fab fa-linux', 'fab fa-arch-linux', 'fab fa-linux', 'fab fa-linux'])
  })
})
