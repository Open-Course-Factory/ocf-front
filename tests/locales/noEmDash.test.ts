// @vitest-environment node
/**
 * No em dash in anything a user reads, in French or in English: a sentence
 * dash reads as a note to self, not as something a teacher would say aloud.
 * This guard scans every string literal in src/ and every Vue template,
 * comments excluded, so a dash cannot slip back into a translation, a toast
 * or a help page.
 *
 * Flagged: "—" anywhere, and its ASCII stand-in " -- ". A string that is only
 * "—" is allowed: tables use it as the empty-cell glyph, not as a sentence
 * dash. verifyTemplates.ts is exempt from the " -- " rule because it writes
 * shell scripts, where `grep -qF -- "$x"` is the end-of-options marker.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { parse as parseSfc } from '@vue/compiler-sfc'
import { describe, expect, it } from 'vitest'

const ROOT = join(__dirname, '../..')
const SRC = join(ROOT, 'src')
const SHELL_SCRIPT_FILES = ['src/utils/verifyTemplates.ts']
const EMPTY_CELL = /^—$/
const QUOTED_EMPTY_CELL = /(['"])—\1/g

function dashPattern(file: string): RegExp {
  return SHELL_SCRIPT_FILES.includes(relative(ROOT, file)) ? /—/ : /—| -- /
}

function lineOf(code: string, index: number): number {
  return code.slice(0, index).split('\n').length
}

function stringLiteralLines(code: string, lineOffset: number, dash: RegExp): number[] {
  const source = ts.createSourceFile('x.ts', code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const lines: number[] = []
  const visit = (node: ts.Node) => {
    if (
      (ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)) &&
      !EMPTY_CELL.test(node.text) &&
      dash.test(node.text)
    ) {
      // Point at the dash itself: a prompt template spans dozens of lines.
      // An escaped dash (\u2014) is not in the raw text, so fall back to the start of the literal.
      const raw = node.getText()
      const hits = [...raw.matchAll(new RegExp(dash, 'g'))].map((m) => node.getStart() + m.index)
      for (const pos of hits.length ? hits : [node.getStart()]) {
        lines.push(lineOf(code, pos) + lineOffset)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return [...new Set(lines)]
}

function templateLines(template: string, lineOffset: number, dash: RegExp): number[] {
  const visible = template
    .replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ' '))
    .replace(QUOTED_EMPTY_CELL, '')
  return visible
    .split('\n')
    .flatMap((line, i) => (dash.test(line) ? [i + 1 + lineOffset] : []))
}

function offendingLines(file: string): number[] {
  const code = readFileSync(file, 'utf8')
  const dash = dashPattern(file)
  if (!file.endsWith('.vue')) return stringLiteralLines(code, 0, dash)
  const { descriptor } = parseSfc(code, { filename: file })
  const blocks = [descriptor.script, descriptor.scriptSetup].filter((b) => b !== null)
  return [
    ...blocks.flatMap((b) => stringLiteralLines(b.content, b.loc.start.line - 1, dash)),
    ...(descriptor.template
      ? templateLines(descriptor.template.content, descriptor.template.loc.start.line - 1, dash)
      : []),
  ]
}

describe('user-visible text', () => {
  it('contains no em dash or sentence dash', () => {
    const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.(ts|vue)$/.test(f) && !f.endsWith('.d.ts'))
      .map((f) => join(SRC, f))
    const offenders = files.flatMap((file) =>
      offendingLines(file).map((line) => `${relative(ROOT, file)}:${line}`),
    )
    expect(offenders, `Sentence dash in user text:\n${offenders.join('\n')}`).toEqual([])
  })
})
