/**
 * The keys a phone keyboard lacks for a shell, and the bytes each one sends.
 */

/**
 * What a key sends while Ctrl is held: a letter (or @ [ \ ] ^ _) becomes its
 * control character, as a terminal does (Ctrl+C is ETX, 0x03). Anything else
 * goes through unchanged.
 */
export function withCtrl(data: string): string {
  if (data.length !== 1) return data
  const code = data.toUpperCase().charCodeAt(0)
  return code >= 0x40 && code <= 0x5f ? String.fromCharCode(code & 0x1f) : data
}
