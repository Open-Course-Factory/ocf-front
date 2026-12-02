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

const ARROW_FINAL = { up: 'A', down: 'B', right: 'C', left: 'D' } as const

/** The keys of the bar, in the order it shows them. */
export const PHONE_KEYS = ['esc', 'tab', 'up', 'down', 'left', 'right', '|', '~', '/', '-'] as const
export type PhoneKey = typeof PHONE_KEYS[number]

/**
 * The bytes a key sends. Arrows follow the cursor mode a program asked for,
 * as xterm's own keys do: vim and less switch to application mode (SS3),
 * the shell stays in normal mode (CSI).
 */
export function keySequence(key: PhoneKey, applicationCursor: boolean): string {
  if (key === 'esc') return '\x1b'
  if (key === 'tab') return '\t'
  if (key in ARROW_FINAL) return (applicationCursor ? '\x1bO' : '\x1b[') + ARROW_FINAL[key as keyof typeof ARROW_FINAL]
  return key
}
