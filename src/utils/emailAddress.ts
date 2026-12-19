/** The shape of an address the account pages accept before asking ocf-core: something@domain.tld. */
export function looksLikeEmailAddress(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}
