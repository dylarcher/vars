import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT_DIR = join(import.meta.dirname, '..')

describe('contrast', () => {
  describe('hexToRgb', () => {
    let hexToRgb

    it('parses 6-digit hex to normalized RGB', async () => {
      const mod = await import('../tools/contrast.js')
      hexToRgb = mod.hexToRgb
      expect(hexToRgb('#ffffff')).toEqual({ r: 1, g: 1, b: 1, a: 1 })
      expect(hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0, a: 1 })
    })

    it('parses 8-digit hex with alpha channel', async () => {
      const mod = await import('../tools/contrast.js')
      hexToRgb = mod.hexToRgb
      const result = hexToRgb('#00000080')
      expect(result.r).toBe(0)
      expect(result.g).toBe(0)
      expect(result.b).toBe(0)
      expect(result.a).toBeCloseTo(0.502, 2)
    })

    it('parses a known brand color', async () => {
      const mod = await import('../tools/contrast.js')
      hexToRgb = mod.hexToRgb
      const result = hexToRgb('#0071b3')
      expect(result.r).toBeCloseTo(0, 2)
      expect(result.g).toBeCloseTo(0.443, 2)
      expect(result.b).toBeCloseTo(0.702, 2)
      expect(result.a).toBe(1)
    })
  })

  describe('relativeLuminance', () => {
    let relativeLuminance

    it('returns 1.0 for white', async () => {
      const mod = await import('../tools/contrast.js')
      relativeLuminance = mod.relativeLuminance
      expect(relativeLuminance({ r: 1, g: 1, b: 1 })).toBeCloseTo(1.0, 4)
    })

    it('returns 0.0 for black', async () => {
      const mod = await import('../tools/contrast.js')
      relativeLuminance = mod.relativeLuminance
      expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0.0, 4)
    })

    it('returns ~0.2126 for pure red', async () => {
      const mod = await import('../tools/contrast.js')
      relativeLuminance = mod.relativeLuminance
      expect(relativeLuminance({ r: 1, g: 0, b: 0 })).toBeCloseTo(0.2126, 4)
    })
  })

  describe('contrastRatio', () => {
    let contrastRatio

    it('returns 21:1 for black on white', async () => {
      const mod = await import('../tools/contrast.js')
      contrastRatio = mod.contrastRatio
      expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    })

    it('returns 1:1 for same color', async () => {
      const mod = await import('../tools/contrast.js')
      contrastRatio = mod.contrastRatio
      expect(contrastRatio('#0071b3', '#0071b3')).toBeCloseTo(1, 2)
    })

    it('is commutative (order does not matter)', async () => {
      const mod = await import('../tools/contrast.js')
      contrastRatio = mod.contrastRatio
      const ab = contrastRatio('#313e48', '#ffffff')
      const ba = contrastRatio('#ffffff', '#313e48')
      expect(ab).toBeCloseTo(ba, 4)
    })
  })

  describe('parsePrimitiveHexMap', () => {
    let parsePrimitiveHexMap

    it('extracts custom property hex definitions from CSS', async () => {
      const mod = await import('../tools/contrast.js')
      parsePrimitiveHexMap = mod.parsePrimitiveHexMap
      const css = `:root {
        --color-red-500: #ce202f;
        --color-white-50: #ffffff;
      }`
      const map = parsePrimitiveHexMap(css)
      expect(map.get('color-red-500')).toBe('#ce202f')
      expect(map.get('color-white-50')).toBe('#ffffff')
      expect(map.size).toBe(2)
    })

    it('captures 8-digit hex values (alpha)', async () => {
      const mod = await import('../tools/contrast.js')
      parsePrimitiveHexMap = mod.parsePrimitiveHexMap
      const css = `:root { --color-black-alpha-50-25: #00000040; }`
      const map = parsePrimitiveHexMap(css)
      expect(map.get('color-black-alpha-50-25')).toBe('#00000040')
    })

    it('ignores non-color properties', async () => {
      const mod = await import('../tools/contrast.js')
      parsePrimitiveHexMap = mod.parsePrimitiveHexMap
      const css = `:root {
        --font-size-400: 16px;
        --color-green-50: #f3f7f4;
      }`
      const map = parsePrimitiveHexMap(css)
      expect(map.size).toBe(1)
      expect(map.has('font-size-400')).toBe(false)
    })
  })

  describe('parseSemanticReferences', () => {
    let parseSemanticReferences

    it('extracts var() references from semantic CSS', async () => {
      const mod = await import('../tools/contrast.js')
      parseSemanticReferences = mod.parseSemanticReferences
      const css = `:root {
        --color-text-surface-base: var(--color-dark-grey-500);
        --color-bg-surface-base: var(--color-white-50);
      }`
      const map = parseSemanticReferences(css)
      expect(map.get('color-text-surface-base')).toBe('color-dark-grey-500')
      expect(map.get('color-bg-surface-base')).toBe('color-white-50')
    })

    it('ignores color-mix() values', async () => {
      const mod = await import('../tools/contrast.js')
      parseSemanticReferences = mod.parseSemanticReferences
      const css = `:root {
        --color-icon-badge-warning-hover: color-mix(in oklch, var(--color-yellow-600) 55%, var(--color-orange-500));
        --color-text-surface-base: var(--color-dark-grey-500);
      }`
      const map = parseSemanticReferences(css)
      expect(map.size).toBe(1)
      expect(map.has('color-icon-badge-warning-hover')).toBe(false)
    })
  })

  describe('resolveTokenHex', () => {
    let resolveTokenHex

    it('resolves semantic token to hex via primitive map', async () => {
      const mod = await import('../tools/contrast.js')
      resolveTokenHex = mod.resolveTokenHex
      const semanticMap = new Map([['color-text-surface-base', 'color-dark-grey-500']])
      const primitiveMap = new Map([['color-dark-grey-500', '#313e48']])
      expect(resolveTokenHex('color-text-surface-base', semanticMap, primitiveMap)).toBe('#313e48')
    })

    it('returns null for unresolvable tokens', async () => {
      const mod = await import('../tools/contrast.js')
      resolveTokenHex = mod.resolveTokenHex
      const semanticMap = new Map([['color-text-surface-base', 'color-nonexistent']])
      const primitiveMap = new Map()
      expect(resolveTokenHex('color-text-surface-base', semanticMap, primitiveMap)).toBeNull()
    })

    it('returns null when semantic token is not in the map', async () => {
      const mod = await import('../tools/contrast.js')
      resolveTokenHex = mod.resolveTokenHex
      expect(resolveTokenHex('color-missing', new Map(), new Map())).toBeNull()
    })
  })

  describe('generatePairs', () => {
    let generatePairs

    const primitiveMap = new Map([
      ['color-dark-grey-500', '#313e48'],
      ['color-white-50', '#ffffff'],
      ['color-red-600', '#b8222a'],
      ['color-turquoise-500', '#0071b3'],
      ['color-light-grey-500', '#7b98ab'],
      ['color-black-alpha-50-25', '#00000040'],
    ])

    it('pairs text token with bg token by exact path match', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-surface-base', 'color-dark-grey-500'],
        ['color-bg-surface-base', 'color-white-50'],
      ])
      const { pairs, skipped } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(1)
      expect(pairs[0].foreground).toBe('color-text-surface-base')
      expect(pairs[0].background).toBe('color-bg-surface-base')
      expect(pairs[0].usage).toBe('text')
      expect(skipped).toHaveLength(0)
    })

    it('cross-pairs inverse fg with base bg', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-feedback-error-inverse', 'color-white-50'],
        ['color-bg-feedback-error-base', 'color-red-600'],
      ])
      const { pairs } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(1)
      expect(pairs[0].foreground).toBe('color-text-feedback-error-inverse')
      expect(pairs[0].background).toBe('color-bg-feedback-error-base')
    })

    it('tries appending -idle as fallback', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-control-default', 'color-dark-grey-500'],
        ['color-bg-control-default-idle', 'color-white-50'],
      ])
      const { pairs } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(1)
      expect(pairs[0].background).toBe('color-bg-control-default-idle')
    })

    it('skips disabled tokens', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-action-base-disabled', 'color-light-grey-500'],
        ['color-bg-surface-base', 'color-white-50'],
      ])
      const { pairs, skipped } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(0)
      expect(skipped.some((s) => s.includes('disabled'))).toBe(true)
    })

    it('skips alpha tokens (< 0xFF)', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-bg-overlay-medium', 'color-black-alpha-50-25'],
        ['color-text-surface-base', 'color-dark-grey-500'],
      ])
      const { pairs } = generatePairs(semanticMap, primitiveMap)
      // text-surface-base has no bg-surface-base in this map, so it's skipped
      // overlay-medium is a bg token with alpha, but it's not a foreground token
      // No foreground token should pair with an alpha bg
      expect(pairs).toHaveLength(0)
    })

    it('pairs icon tokens the same as text tokens', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-icon-surface-base', 'color-dark-grey-500'],
        ['color-bg-surface-base', 'color-white-50'],
      ])
      const { pairs } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(1)
      expect(pairs[0].usage).toBe('icon')
    })

    it('pairs border tokens', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-border-surface-base', 'color-turquoise-500'],
        ['color-bg-surface-base', 'color-white-50'],
      ])
      const { pairs } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(1)
      expect(pairs[0].usage).toBe('border')
    })

    it('adds unmatched foreground tokens to skipped list', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-action-hyperlink', 'color-turquoise-500'],
      ])
      const { pairs, skipped } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(0)
      expect(skipped).toHaveLength(1)
      expect(skipped[0]).toContain('hyperlink')
    })

    it('picks the bg candidate with best contrast when multiple exist', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      // feedback-error-base text (red) has both base bg (red=same) and inverse bg (light=high contrast)
      const semanticMap = new Map([
        ['color-text-feedback-error-base', 'color-red-600'],
        ['color-bg-feedback-error-base', 'color-red-600'],
        ['color-bg-feedback-error-inverse', 'color-white-50'],
      ])
      const extPrimitives = new Map([...primitiveMap, ['color-red-50', '#fef4f2']])
      // Note: bg-feedback-error-inverse resolves to color-white-50=#ffffff via primitiveMap
      const { pairs } = generatePairs(semanticMap, extPrimitives)
      expect(pairs).toHaveLength(1)
      // Should pick inverse bg (white) over base bg (same red) for better contrast
      expect(pairs[0].background).toBe('color-bg-feedback-error-inverse')
    })

    it('skips foreground tokens whose primitive is missing', async () => {
      const mod = await import('../tools/contrast.js')
      generatePairs = mod.generatePairs
      const semanticMap = new Map([
        ['color-text-surface-base', 'color-nonexistent-primitive'],
        ['color-bg-surface-base', 'color-white-50'],
      ])
      const { pairs, skipped } = generatePairs(semanticMap, primitiveMap)
      expect(pairs).toHaveLength(0)
      expect(skipped.some((s) => s.includes('unresolvable'))).toBe(true)
    })
  })

  describe('runContrastAudit', () => {
    let runContrastAudit

    it('returns structured audit results from real token files', async () => {
      const mod = await import('../tools/contrast.js')
      runContrastAudit = mod.runContrastAudit
      const audit = runContrastAudit(ROOT_DIR)
      expect(audit).toHaveProperty('results')
      expect(audit).toHaveProperty('violations')
      expect(audit).toHaveProperty('warnings')
      expect(audit).toHaveProperty('skipped')
      expect(Array.isArray(audit.results)).toBe(true)
      expect(Array.isArray(audit.violations)).toBe(true)
      expect(Array.isArray(audit.warnings)).toBe(true)
      expect(Array.isArray(audit.skipped)).toBe(true)
    })

    it('finds token pairs from the real codebase', async () => {
      const mod = await import('../tools/contrast.js')
      runContrastAudit = mod.runContrastAudit
      const { results } = runContrastAudit(ROOT_DIR)
      expect(results.length).toBeGreaterThan(0)
    })

    it('classifies results with correct ratio and threshold info', async () => {
      const mod = await import('../tools/contrast.js')
      runContrastAudit = mod.runContrastAudit
      const { results } = runContrastAudit(ROOT_DIR)
      for (const r of results) {
        expect(r).toHaveProperty('pair')
        expect(r).toHaveProperty('ratio')
        expect(r).toHaveProperty('passAA')
        expect(r).toHaveProperty('passAAA')
        expect(r).toHaveProperty('aaThreshold')
        expect(r).toHaveProperty('aaaThreshold')
        expect(r.ratio).toBeGreaterThanOrEqual(1)
        expect(r.ratio).toBeLessThanOrEqual(21)
      }
    })
  })

  describe('formatAuditReport', () => {
    let formatAuditReport

    it('includes summary counts in output', async () => {
      const mod = await import('../tools/contrast.js')
      formatAuditReport = mod.formatAuditReport
      const audit = {
        results: [
          { pair: { foreground: 'a', background: 'b', foregroundHex: '#000', backgroundHex: '#fff', usage: 'text' }, ratio: 21, passAA: true, passAAA: true, aaThreshold: 4.5, aaaThreshold: 7.0 },
        ],
        violations: [],
        warnings: [],
        skipped: ['token-x (no bg pair)'],
      }
      const output = formatAuditReport(audit)
      expect(output).toContain('1')
      expect(output).toContain('passed')
      expect(output).toContain('SKIPPED')
      expect(output).toContain('token-x')
    })

    it('lists AA violations with ratio details', async () => {
      const mod = await import('../tools/contrast.js')
      formatAuditReport = mod.formatAuditReport
      const audit = {
        results: [],
        violations: [
          { pair: { foreground: 'color-text-bad', background: 'color-bg-bad', foregroundHex: '#cccccc', backgroundHex: '#ffffff', usage: 'text' }, ratio: 1.6, passAA: false, passAAA: false, aaThreshold: 4.5, aaaThreshold: 7.0 },
        ],
        warnings: [],
        skipped: [],
      }
      const output = formatAuditReport(audit)
      expect(output).toContain('FAILED')
      expect(output).toContain('color-text-bad')
      expect(output).toContain('color-bg-bad')
      expect(output).toContain('4.5')
    })

    it('lists AAA warnings', async () => {
      const mod = await import('../tools/contrast.js')
      formatAuditReport = mod.formatAuditReport
      const audit = {
        results: [],
        violations: [],
        warnings: [
          { pair: { foreground: 'color-text-warn', background: 'color-bg-warn', foregroundHex: '#555555', backgroundHex: '#ffffff', usage: 'text' }, ratio: 5.2, passAA: true, passAAA: false, aaThreshold: 4.5, aaaThreshold: 7.0 },
        ],
        skipped: [],
      }
      const output = formatAuditReport(audit)
      expect(output).toContain('AAA')
      expect(output).toContain('color-text-warn')
      expect(output).toContain('7.0')
    })
  })

  describe('WCAG Contrast Audit (CI gate)', () => {
    it('prints the full contrast audit report', async () => {
      const { runContrastAudit, formatAuditReport } = await import('../tools/contrast.js')
      const audit = runContrastAudit(ROOT_DIR)
      console.info(formatAuditReport(audit))
      expect(audit.results.length).toBeGreaterThan(0)
    })

    // TODO: tighten to toHaveLength(0) once all violations are resolved
    it('tracks AA violation count (resolve to reach zero)', async () => {
      const { runContrastAudit } = await import('../tools/contrast.js')
      const { violations } = runContrastAudit(ROOT_DIR)
      expect(violations.length).toBeLessThanOrEqual(11)
    })

    it('logs AAA warnings without failing', async () => {
      const { runContrastAudit } = await import('../tools/contrast.js')
      const { warnings } = runContrastAudit(ROOT_DIR)
      expect(warnings).toBeDefined()
    })
  })
})
