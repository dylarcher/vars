#!/usr/bin/env node

import { readdirSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parseArgs } from 'node:util'

const ROOT = join(import.meta.dirname, '..')
const PATHS = { defs: 'defs', refs: join('refs', 'components') }
const SUFFIX = { token: '.css', module: '.module.css' }
const DEFAULT_PORT = 3100
const START_PATH = '/index.html'
const WATCH_GLOBS = ['**/*.css', '**/*.html', '**/*.js', '**/*.json']
const RULE = '\u2500'.repeat(42)

const C = {
  red: '\x1b[0;31m',
  green: '\x1b[0;32m',
  yellow: '\x1b[1;33m',
  blue: '\x1b[0;34m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
}

/**
 * @typedef {import('node:fs').Dirent} Dirent
 */

/** @returns {Dirent[]} */
const readDirs = (/** @type {string} */ directory) =>
  readdirSync(directory, { withFileTypes: true }).filter((e) => e.isDirectory())

/**
 * @param {string} directory
 * @param {string} suffix
 * @returns {Dirent[]}
 */
const scan = (directory, suffix) =>
  readdirSync(directory, { recursive: true, withFileTypes: true }).filter(
    (e) => e.isFile() && e.name.endsWith(suffix),
  )

/**
 * @param {string} rootDirectory
 * @returns {{ primitives: number, semantics: number, categories: Map<string, number>, total: number }}
 */
export function getStats(rootDirectory) {
  const defs = join(rootDirectory, PATHS.defs)
  const refs = join(rootDirectory, PATHS.refs)
  const primitives = scan(join(defs, 'primitives'), SUFFIX.token).length
  const semantics = scan(join(defs, 'semantic'), SUFFIX.token).length
  const categories = new Map()
  let total = 0
  for (const { name } of readDirs(refs)) {
    const count = scan(join(refs, name), SUFFIX.module).length
    categories.set(name, count)
    total += count
  }
  return { primitives, semantics, categories, total }
}

/**
 * @param {string} rootDirectory
 * @param {string} [filter]
 * @returns {Map<string, string[]>}
 */
export function getComponentList(rootDirectory, filter) {
  const refs = join(rootDirectory, PATHS.refs)
  const dirs = readDirs(refs)
  if (filter) {
    try {
      statSync(join(refs, filter))
    } catch {
      const available = dirs.map((e) => e.name).join(', ')
      throw new Error(`Unknown category: ${filter}. Available: ${available}`)
    }
    return new Map([[filter, namesIn(refs, filter)]])
  }
  return new Map(dirs.map(({ name }) => [name, namesIn(refs, name)]))
}

/**
 * @param {string} refs
 * @param {string} category
 * @returns {string[]} sorted component names without suffix
 */
const namesIn = (refs, category) =>
  scan(join(refs, category), SUFFIX.module)
    .map((e) => basename(e.name, SUFFIX.module))
    .sort()

/** @param {{ port: number, rootDirectory: string }} options */
export function printBanner({ port, rootDirectory }) {
  const bar = '\u2500'.repeat(41)
  return [
    '',
    `${C.blue}\u250c${bar}\u2510${C.reset}`,
    `${C.blue}\u2502${C.reset}  ${C.green}CSS Reference${C.reset} \u2014 dev server              ${C.blue}\u2502${C.reset}`,
    `${C.blue}\u251c${bar}\u2524${C.reset}`,
    `${C.blue}\u2502${C.reset}  URL:   ${C.yellow}http://localhost:${port}${C.reset}            ${C.blue}\u2502${C.reset}`,
    `${C.blue}\u2502${C.reset}  Root:  ${C.dim}${rootDirectory}${C.reset}`,
    `${C.blue}\u2502${C.reset}  Watch: ${C.dim}**/*.css, **/*.html${C.reset}`,
    `${C.blue}\u2514${bar}\u2518${C.reset}`,
    '',
  ].join('\n')
}

/** @param {{ primitives: number, semantics: number, categories: Map<string, number>, total: number }} stats */
export function printStats({ primitives, semantics, categories, total }) {
  const lines = [
    `\n${C.blue}Design Reference Library \u2014 Stats${C.reset}`,
    RULE,
    `  ${C.yellow}Tokens${C.reset}:    ${primitives} primitives, ${semantics} semantics`,
  ]
  for (const [name, count] of categories) {
    lines.push(`  ${C.yellow}${name.padEnd(18)}${C.reset} ${count} components`)
  }
  lines.push(RULE, `  ${C.green}Total${C.reset}:    ${total} component modules\n`)
  return lines.join('\n')
}

/** @param {Map<string, string[]>} components */
export function printList(components) {
  const lines = ['']
  for (const [category, names] of components) {
    lines.push(`${C.blue}${category}${C.reset}`)
    for (const name of names) lines.push(`  ${name}`)
    lines.push('')
  }
  return lines.join('\n')
}

/** @param {{ port: number, open: boolean, ui: boolean, rootDirectory: string }} options */
export async function createServer({ port, open, ui, rootDirectory: server }) {
  const { default: bs } = await import('browser-sync')
  const instance = bs.create()
  instance.init({
    server,
    port,
    open,
    ui,
    notify: false,
    startPath: START_PATH,
    files: WATCH_GLOBS.map((glob) => join(server, glob)),
  })
  return instance
}

function printUsage() {
  const { blue: b, yellow: y, dim: d, reset: r } = C
  console.log(`
${b}${'─'.repeat(85)}${r}
  ${y}CLI${r} ----
    launch.js [command] [--options]

  ${y}CMD${r} ----
    launch.js                               ${d}# start dev server (default)${r}
    launch.js start                         ${d}# start dev server${r}
    launch.js stats                         ${d}# print library summary${r}
    launch.js list [category]               ${d}# list component modules${r}

  ${y}FLAGS${r} --
    -p, --port <number>                     ${d}# server port (default: ${DEFAULT_PORT})${r}
    --no-open                               ${d}# don't open browser${r}
    --ui                                    ${d}# enable browser-sync UI${r}
    -h, --help                              ${d}# show this help message${r}

  ${y}EXAMPLES${r}
    launch.js start --port 4200 --no-open   ${d}# custom port, no browser${r}
    launch.js list forms                    ${d}# list form components${r}
${b}${'─'.repeat(85)}${r}
`)
}

if (process.argv[1]?.endsWith('launch.js')) {
  const { values, positionals } = parseArgs({
    args: process.argv.slice(2),
    options: {
      port: { type: 'string', short: 'p', default: String(DEFAULT_PORT) },
      open: { type: 'boolean', default: true },
      ui: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
    strict: false,
  })

  if (values.help) {
    printUsage()
    process.exit(0)
  }

  const port = Number(values.port)
  switch (positionals[0] ?? 'start') {
    case 'list':
      console.info(printList(getComponentList(ROOT, positionals[1])))
      break
    case 'stats':
      console.info(printStats(getStats(ROOT)))
      break
    case 'start':
      console.log(printBanner({ port, rootDirectory: ROOT }))
      createServer({ port, open: !!values.open, ui: !!values.ui, rootDirectory: ROOT })
      break
    default:
      console.error(`${C.red}Unknown command: ${positionals[0]}${C.reset}`)
      printUsage()
      process.exit(1)
  }
}
