// Keeps the styles on their tokens: no raw values in CSS Modules, no references to undefined variables.
import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const src = join(root, 'src')
const tokensFile = join(src, 'ui', 'tokens.css')

const files = readdirSync(src, { recursive: true })
  .map((name) => join(src, name))
  .filter((path) => /\.(css|tsx?)$/.test(path))

const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

const rawValues = [
  { pattern: /#[0-9a-f]{3,8}\b/gi, what: 'a hex color' },
  { pattern: /\b(?:rgba?|hsla?|oklch|lab)\(/gi, what: 'a color function' },
  { pattern: /(?<![\w-])-?\d*\.?\d+px\b/g, what: 'a px value' },
  { pattern: /(?<![\w-])\d*\.?\d+m?s\b/g, what: 'a duration' },
]

const defined = new Set()
const used = []
const errors = []

for (const path of files) {
  const text = stripComments(readFileSync(path, 'utf8'))
  const name = relative(root, path)
  for (const [, variable] of text.matchAll(/(--[\w-]+)\s*:/g)) defined.add(variable)
  for (const [, variable] of text.matchAll(/var\((--[\w-]+)/g)) used.push({ name, variable })

  // Raw colors reach components only through semantic tokens, so a theme is one place to change.
  if (path !== tokensFile) {
    for (const [, variable] of text.matchAll(/var\((--palette-[\w-]+)\)/g)) {
      errors.push(`${name}: var(${variable}) is a raw color; use a --color-* token`)
    }
  }

  if (!path.endsWith('.module.css')) continue
  for (const { pattern, what } of rawValues) {
    for (const match of text.matchAll(pattern)) {
      errors.push(`${name}: ${what} "${match[0]}"; add a token to src/ui/tokens.css`)
    }
  }
}

for (const { name, variable } of used) {
  if (!defined.has(variable)) errors.push(`${name}: var(${variable}) is never defined`)
}

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`tokens ok: ${defined.size} variables, ${used.length} references`)
