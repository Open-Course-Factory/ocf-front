/**
 * The file of generated passwords, the same from the import dialog and from a
 * class's password regeneration: name, email, password. A name or an email
 * that would run as a spreadsheet formula is neutralised; the password is kept
 * byte for byte, only quoted.
 */
import { describe, it, expect } from 'vitest'
import { credentialsCsv } from '../../src/services/domain/bulkImport'

describe('credentialsCsv', () => {
  it('writes one line per account under a name, email, password header', () => {
    expect(credentialsCsv([{ name: 'Inès Robert', email: 'ines@example.com', password: 'a,b"c' }]).split('\n')).toEqual([
      'name,email,password',
      '"Inès Robert","ines@example.com","a,b""c"',
    ])
  })

  it('neutralises a name or an email that would run as a formula, never the password', () => {
    const [, line] = credentialsCsv([{ name: '=HYPERLINK("x")', email: '+33@example.com', password: '=pass' }]).split('\n')

    expect(line).toBe(`"'=HYPERLINK(""x"")","'+33@example.com","=pass"`)
  })
})
