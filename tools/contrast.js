/**
 * @param {string} hex - e.g. "#0071b3" or "#00000080"
 * @returns {{ r: number, g: number, b: number, a: number }}
 */
export function hexToRgb(hex) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16) / 255
  const g = parseInt(h.slice(2, 4), 16) / 255
  const b = parseInt(h.slice(4, 6), 16) / 255
  const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
  return { r, g, b, a }
}

/**
 * WCAG 2.1 sRGB linearization.
 * @param {number} c - sRGB channel [0,1]
 * @returns {number}
 */
const linearize = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/**
 * WCAG 2.1 relative luminance.
 * @param {{ r: number, g: number, b: number }} rgb
 * @returns {number}
 */
export function relativeLuminance({ r, g, b }) {
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

/**
 * WCAG contrast ratio between two hex colors.
 * @param {string} hex1
 * @param {string} hex2
 * @returns {number} ratio [1, 21]
 */
export function contrastRatio(hex1, hex2) {
  const l1 = relativeLuminance(hexToRgb(hex1))
  const l2 = relativeLuminance(hexToRgb(hex2))
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

const HEX_PROP = /--(color-[\w-]+):\s*(#[0-9a-fA-F]{3,8})\s*;/g
const VAR_REF = /--(color-[\w-]+):\s*var\(--(color-[\w-]+)\)\s*;/g

/**
 * Parse CSS and extract custom property hex definitions.
 * @param {string} cssText
 * @returns {Map<string, string>}
 */
export function parsePrimitiveHexMap(cssText) {
  const map = new Map()
  for (const [, name, hex] of cssText.matchAll(HEX_PROP)) {
    map.set(name, hex)
  }
  return map
}

/**
 * Parse semantic CSS and extract var() references.
 * @param {string} cssText
 * @returns {Map<string, string>}
 */
export function parseSemanticReferences(cssText) {
  const map = new Map()
  for (const [, name, ref] of cssText.matchAll(VAR_REF)) {
    map.set(name, ref)
  }
  return map
}

/**
 * Resolve a semantic token name to its hex color.
 * @param {string} tokenName
 * @param {Map<string, string>} semanticMap
 * @param {Map<string, string>} primitiveMap
 * @returns {string | null}
 */
export function resolveTokenHex(tokenName, semanticMap, primitiveMap) {
  const ref = semanticMap.get(tokenName)
  if (!ref) return null
  return primitiveMap.get(ref) ?? null
}

const USAGE_PREFIXES = ['color-text-', 'color-icon-', 'color-border-']
const USAGE_TYPES = /** @type {const} */ ({ 'color-text-': 'text', 'color-icon-': 'icon', 'color-border-': 'border' })

/**
 * @param {string} hex
 * @returns {boolean}
 */
const isOpaque = (hex) => hex.replace('#', '').length <= 6 || parseInt(hex.slice(7), 16) === 255

/**
 * @typedef {object} TokenPair
 * @property {string} foreground
 * @property {string} background
 * @property {string} foregroundHex
 * @property {string} backgroundHex
 * @property {'text' | 'icon' | 'border'} usage
 */

/**
 * Generate foreground/background token pairs from semantic token maps.
 * @param {Map<string, string>} semanticMap - all semantic tokens merged
 * @param {Map<string, string>} primitiveMap - primitive hex lookup
 * @returns {{ pairs: TokenPair[], skipped: string[] }}
 */
export function generatePairs(semanticMap, primitiveMap) {
  const pairs = []
  const skipped = []

  // Build a set of bg token names for lookup
  const bgTokens = new Set(
    [...semanticMap.keys()].filter((k) => k.startsWith('color-bg-')),
  )

  for (const [tokenName] of semanticMap) {
    const prefix = USAGE_PREFIXES.find((p) => tokenName.startsWith(p))
    if (!prefix) continue

    // Skip disabled tokens
    if (tokenName.includes('disabled')) {
      skipped.push(`${tokenName} (disabled)`)
      continue
    }

    const usage = USAGE_TYPES[prefix]
    const path = tokenName.slice(prefix.length)

    // Resolve foreground hex
    const fgHex = resolveTokenHex(tokenName, semanticMap, primitiveMap)
    if (!fgHex) {
      skipped.push(`${tokenName} (unresolvable)`)
      continue
    }

    // Skip alpha foreground
    if (!isOpaque(fgHex)) {
      skipped.push(`${tokenName} (alpha)`)
      continue
    }

    // Find best bg candidate by contrast
    const candidates = findBgCandidates(path, bgTokens)
    let bestBg = null
    let bestBgHex = null
    let bestRatio = 0

    for (const candidate of candidates) {
      const hex = resolveTokenHex(candidate, semanticMap, primitiveMap)
      if (!hex || !isOpaque(hex)) continue
      const ratio = contrastRatio(fgHex, hex)
      if (ratio > bestRatio) {
        bestRatio = ratio
        bestBg = candidate
        bestBgHex = hex
      }
    }

    if (!bestBg || !bestBgHex) {
      skipped.push(`${tokenName} (no bg pair)`)
      continue
    }

    // Skip decorative/co-located tokens where fg and bg are the same color
    if (bestRatio < 1.1) {
      skipped.push(`${tokenName} (decorative, same color as bg)`)
      continue
    }

    pairs.push({ foreground: tokenName, background: bestBg, foregroundHex: fgHex, backgroundHex: bestBgHex, usage })
  }

  return { pairs, skipped }
}

/**
 * Find all candidate bg tokens for a given path, ordered by specificity.
 * Returns multiple candidates so the caller can pick by best contrast.
 * @param {string} path - the path after the usage prefix
 * @param {Set<string>} bgTokens
 * @returns {string[]}
 */
function findBgCandidates(path, bgTokens) {
  const candidates = []

  const exact = `color-bg-${path}`
  if (bgTokens.has(exact)) candidates.push(exact)

  // Cross-pair: inverse fg -> base bg
  if (path.endsWith('-inverse')) {
    const basePath = path.replace(/-inverse$/, '-base')
    const candidate = `color-bg-${basePath}`
    if (bgTokens.has(candidate)) candidates.push(candidate)
  }

  // Cross-pair: base fg -> inverse bg
  if (path.endsWith('-base')) {
    const inversePath = path.replace(/-base$/, '-inverse')
    const candidate = `color-bg-${inversePath}`
    if (bgTokens.has(candidate)) candidates.push(candidate)
  }

  // Idle fallback: try appending -idle
  const idleFallback = `color-bg-${path}-idle`
  if (bgTokens.has(idleFallback)) candidates.push(idleFallback)

  return candidates
}

import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const SEMANTIC_FILES = ['bg.css', 'text.css', 'icons.css', 'borders.css', 'noref.css', 'utils.css']

/** @type {Record<string, { aa: number, aaa: number }>} */
const THRESHOLDS = {
  text: { aa: 4.5, aaa: 7.0 },
  icon: { aa: 3.0, aaa: 4.5 },
  border: { aa: 3.0, aaa: 4.5 },
}

/**
 * @typedef {object} ContrastResult
 * @property {TokenPair} pair
 * @property {number} ratio
 * @property {boolean} passAA
 * @property {boolean} passAAA
 * @property {number} aaThreshold
 * @property {number} aaaThreshold
 */

/**
 * Run WCAG contrast audit on all token pairs.
 * @param {string} rootDirectory
 * @returns {{ results: ContrastResult[], violations: ContrastResult[], warnings: ContrastResult[], skipped: string[] }}
 */
export function runContrastAudit(rootDirectory) {
  const primitiveCss = readFileSync(join(rootDirectory, 'defs', 'primitives', 'colors.css'), 'utf8')
  const primitiveMap = parsePrimitiveHexMap(primitiveCss)

  const semanticMap = new Map()
  for (const file of SEMANTIC_FILES) {
    const css = readFileSync(join(rootDirectory, 'defs', 'semantic', file), 'utf8')
    for (const [k, v] of parseSemanticReferences(css)) {
      semanticMap.set(k, v)
    }
  }

  const { pairs, skipped } = generatePairs(semanticMap, primitiveMap)

  const results = []
  const violations = []
  const warnings = []

  for (const pair of pairs) {
    const ratio = contrastRatio(pair.foregroundHex, pair.backgroundHex)
    const { aa, aaa } = THRESHOLDS[pair.usage]
    const passAA = ratio >= aa
    const passAAA = ratio >= aaa
    const result = { pair, ratio, passAA, passAAA, aaThreshold: aa, aaaThreshold: aaa }
    results.push(result)
    if (!passAA) violations.push(result)
    else if (!passAAA) warnings.push(result)
  }

  return { results, violations, warnings, skipped }
}

const C = {
  red: '\x1b[0;31m',
  green: '\x1b[0;32m',
  yellow: '\x1b[1;33m',
  blue: '\x1b[0;34m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
}

const RULE = '\u2500'.repeat(42)

/**
 * Format audit results for console output.
 * @param {{ violations: ContrastResult[], warnings: ContrastResult[], skipped: string[], results: ContrastResult[] }} audit
 * @returns {string}
 */
export function formatAuditReport({ results, violations, warnings, skipped }) {
  const passed = results.filter((r) => r.passAA).length
  const lines = [
    '',
    `${C.blue}WCAG Contrast Audit${C.reset}`,
    RULE,
    `  ${C.green}\u2713${C.reset} ${passed} pairs passed AA`,
  ]

  if (violations.length > 0) {
    lines.push(`  ${C.red}\u2717${C.reset} ${violations.length} pairs FAILED AA`)
  }
  if (warnings.length > 0) {
    lines.push(`  ${C.yellow}\u26a0${C.reset} ${warnings.length} pairs failed AAA (warnings)`)
  }
  if (skipped.length > 0) {
    lines.push(`  ${C.dim}\u2500${C.reset} ${skipped.length} tokens skipped`)
  }

  if (violations.length > 0) {
    lines.push('', `${C.red}AA VIOLATIONS:${C.reset}`)
    for (const { pair, ratio, aaThreshold } of violations) {
      lines.push(`  --${pair.foreground} on --${pair.background}`)
      lines.push(`    ${ratio.toFixed(1)}:1 (need ${aaThreshold.toFixed(1)}:1)  ${pair.foregroundHex} on ${pair.backgroundHex}`)
    }
  }

  if (warnings.length > 0) {
    lines.push('', `${C.yellow}AAA WARNINGS:${C.reset}`)
    for (const { pair, ratio, aaaThreshold } of warnings) {
      lines.push(`  --${pair.foreground} on --${pair.background}`)
      lines.push(`    ${ratio.toFixed(1)}:1 (need ${aaaThreshold.toFixed(1)}:1)  ${pair.foregroundHex} on ${pair.backgroundHex}`)
    }
  }

  if (skipped.length > 0) {
    lines.push('', `${C.dim}SKIPPED:${C.reset}`)
    for (const s of skipped) {
      lines.push(`  ${C.dim}--${s}${C.reset}`)
    }
  }

  lines.push(RULE, '')
  return lines.join('\n')
}
