// eslint-disable
// @ts-nocheck
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const ROOT_DIR = join(import.meta.dirname, '..')

describe('launch', () => {
  let getStats, getComponentList, printBanner, printStats, printList

  beforeEach(async () => {
    vi.resetModules()
    const mod = await import('../tools/launch.js')
    getStats = mod.getStats
    getComponentList = mod.getComponentList
    printBanner = mod.printBanner
    printStats = mod.printStats
    printList = mod.printList
  })

  describe('getStats', () => {
    it('returns primitive and semantic token counts', () => {
      const stats = getStats(ROOT_DIR)
      expect(stats.primitives).toBe(6)
      expect(stats.semantics).toBe(11)
    })

    it('returns categories as a Map with correct names', () => {
      const stats = getStats(ROOT_DIR)
      expect(stats.categories).toBeInstanceOf(Map)
      expect([...stats.categories.keys()].sort()).toEqual([
        'brand',
        'findbestpricetool',
        'forms',
        'general',
        'layout',
        'typography',
      ])
    })

    it('counts component modules recursively per category', () => {
      const stats = getStats(ROOT_DIR)
      expect(stats.categories.get('brand')).toBe(2)
      expect(stats.categories.get('layout')).toBe(3)
      expect(stats.categories.get('typography')).toBe(14)
      // forms and general have subdirectories
      expect(stats.categories.get('forms')).toBeGreaterThan(15)
      expect(stats.categories.get('general')).toBeGreaterThan(21)
    })

    it('calculates the correct total across all categories', () => {
      const stats = getStats(ROOT_DIR)
      let sum = 0
      for (const count of stats.categories.values()) sum += count
      expect(stats.total).toBe(sum)
    })
  })

  describe('getComponentList', () => {
    it('returns a Map of all categories when no filter is given', () => {
      const list = getComponentList(ROOT_DIR)
      expect(list).toBeInstanceOf(Map)
      expect(list.size).toBe(6)
      for (const [, names] of list) {
        expect(Array.isArray(names)).toBe(true)
        expect(names.length).toBeGreaterThan(0)
      }
    })

    it('returns sorted component names without .module.css extension', () => {
      const list = getComponentList(ROOT_DIR)
      const brand = list.get('brand')
      expect(brand).toContain('icon')
      expect(brand).toContain('illustration')
      for (const name of brand) {
        expect(name).not.toContain('.module.css')
      }
    })

    it('filters by a specific category', () => {
      const list = getComponentList(ROOT_DIR, 'layout')
      expect(list.size).toBe(1)
      expect(list.has('layout')).toBe(true)
      expect(list.get('layout').sort()).toEqual(['grid', 'shelf', 'stack'])
    })

    it('throws for an unknown category', () => {
      expect(() => getComponentList(ROOT_DIR, 'nonexistent')).toThrow(/unknown category/i)
    })
  })

  describe('printBanner', () => {
    it('includes the port and root directory in output', () => {
      const output = printBanner({ port: 3100, rootDirectory: '/test/path' })
      expect(output).toContain('3100')
      expect(output).toContain('/test/path')
    })

    it('includes CSS Reference header', () => {
      const output = printBanner({ port: 4200, rootDirectory: '/x' })
      expect(output).toContain('CSS Reference')
    })
  })

  describe('printStats', () => {
    it('includes primitive and semantic counts', () => {
      const stats = {
        primitives: 5,
        semantics: 9,
        categories: new Map([['brand', 2]]),
        total: 2,
      }
      const output = printStats(stats)
      expect(output).toContain('5')
      expect(output).toContain('9')
    })

    it('includes each category name and count', () => {
      const stats = {
        primitives: 0,
        semantics: 0,
        categories: new Map([
          ['forms', 33],
          ['general', 24],
        ]),
        total: 57,
      }
      const output = printStats(stats)
      expect(output).toContain('forms')
      expect(output).toContain('33')
      expect(output).toContain('general')
      expect(output).toContain('24')
    })

    it('includes the total count', () => {
      const stats = {
        primitives: 0,
        semantics: 0,
        categories: new Map([['a', 10]]),
        total: 10,
      }
      const output = printStats(stats)
      expect(output).toContain('10')
    })
  })

  describe('printList', () => {
    it('includes category names and component names', () => {
      const list = new Map([['brand', ['icon', 'illustration']]])
      const output = printList(list)
      expect(output).toContain('brand')
      expect(output).toContain('icon')
      expect(output).toContain('illustration')
    })

    it('handles multiple categories', () => {
      const list = new Map([
        ['layout', ['grid', 'shelf', 'stack']],
        ['brand', ['icon']],
      ])
      const output = printList(list)
      expect(output).toContain('layout')
      expect(output).toContain('grid')
      expect(output).toContain('brand')
      expect(output).toContain('icon')
    })
  })

  describe('CLI entry point', () => {
    const launchScript = join(ROOT_DIR, 'tools', 'launch.js')
    let origArgv

    beforeEach(() => {
      origArgv = process.argv
      vi.resetModules()
    })

    afterEach(() => {
      process.argv = origArgv
    })

    it('prints help and exits with --help flag', async () => {
      process.argv = ['node', launchScript, '--help']
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => { })
      await import('../tools/launch.js')
      const output = logSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('CLI')
      expect(output).toContain('CMD')
      expect(output).toContain('FLAGS')
      expect(exitSpy).toHaveBeenCalledWith(0)
    })

    it('runs stats command', async () => {
      process.argv = ['node', launchScript, 'stats']
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => { })
      await import('../tools/launch.js')
      const output = infoSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('Total')
    })

    it('runs list command', async () => {
      process.argv = ['node', launchScript, 'list']
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => { })
      await import('../tools/launch.js')
      const output = infoSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('brand')
    })

    it('runs list command with category filter', async () => {
      process.argv = ['node', launchScript, 'list', 'layout']
      vi.restoreAllMocks()
      const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => { })
      await import('../tools/launch.js')
      const output = infoSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('layout')
      expect(output).not.toContain('brand')
    })

    it('runs start command with default port', async () => {
      process.argv = ['node', launchScript, 'start']
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
      vi.doMock('browser-sync', () => ({
        default: { create: () => ({ init: vi.fn() }) },
      }))
      await import('../tools/launch.js')
      const output = logSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('3100')
    })

    it('defaults to start command when no positional given', async () => {
      process.argv = ['node', launchScript]
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
      vi.doMock('browser-sync', () => ({
        default: { create: () => ({ init: vi.fn() }) },
      }))
      await import('../tools/launch.js')
      const output = logSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('3100')
    })

    it('exits with error for unknown command', async () => {
      process.argv = ['node', launchScript, 'bogus']
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => { })
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => { })
      const exitSpy = vi.spyOn(process, 'exit').mockImplementation(() => { })
      await import('../tools/launch.js')
      const output = errorSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(output).toContain('bogus')
      expect(exitSpy).toHaveBeenCalledWith(1)
      // printUsage is also called on unknown command
      const usageOutput = logSpy.mock.calls.map((c) => c.join(' ')).join('\n')
      expect(usageOutput).toContain('CLI')
    })
  })

  describe('createServer', () => {
    it('calls browser-sync with correct configuration', async () => {
      const mockInstance = { init: vi.fn() }
      vi.doMock('browser-sync', () => ({
        default: { create: () => mockInstance },
      }))

      const { createServer } = await import('../tools/launch.js')
      await createServer({ port: 3100, open: true, ui: false, rootDirectory: ROOT_DIR })

      expect(mockInstance.init).toHaveBeenCalledOnce()
      const config = mockInstance.init.mock.calls[0][0]
      expect(config.port).toBe(3100)
      expect(config.server).toBe(ROOT_DIR)
      expect(config.open).toBe(true)
      expect(config.ui).toBe(false)
    })

    it('disables open and enables ui when configured', async () => {
      const mockInstance = { init: vi.fn() }
      vi.doMock('browser-sync', () => ({
        default: { create: () => mockInstance },
      }))

      const { createServer } = await import('../tools/launch.js')
      await createServer({ port: 4200, open: false, ui: true, rootDirectory: ROOT_DIR })

      const config = mockInstance.init.mock.calls[0][0]
      expect(config.port).toBe(4200)
      expect(config.open).toBe(false)
      expect(config.ui).toBe(true)
    })
  })
})
