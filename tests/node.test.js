// eslint-disable
// @ts-nocheck
import { beforeEach, describe, expect, it, vi } from 'vitest'

class MockClassList {
  #aliases = new Set()
  get length() {
    return this.#aliases.size
  }
  add(...names) {
    for (const name of names) this.#aliases.add(name)
  }
  remove(...names) {
    for (const name of names) this.#aliases.delete(name)
  }
  contains(name) {
    return this.#aliases.has(name)
  }
  toArray() {
    return [...this.#aliases]
  }
}

class MockElement {
  tagName = 'DIV'
  classList = new MockClassList()
  children = []
  get childNodes() {
    return this.children
  }
  appendChild(child) {
    this.children.push(child)
    return child
  }
  replaceChildren(...nodes) {
    this.children = [...nodes]
  }
  querySelector(_sel) {
    return null
  }
}

class MockShadowRoot {
  children = []
  adoptedStyleSheets = []
  appendChild(child) {
    this.children.push(child)
    return child
  }
}

class MockCSSStyleSheet {
  cssText = ''
  async replace(text) {
    this.cssText = text
    return this
  }
}

const registry = new Map()
globalThis.HTMLElement = class HTMLElement {
  classList = new MockClassList()
  children = []
  #props = new Map()
  #shadow = null
  get childNodes() {
    return this.children
  }
  get shadowRoot() {
    return this.#shadow
  }
  attachShadow(_init) {
    this.#shadow = new MockShadowRoot()
    return this.#shadow
  }
  appendChild(child) {
    this.children.push(child)
    return child
  }
  replaceChildren(...nodes) {
    this.children = [...nodes]
  }
  querySelector(_sel) {
    return null
  }
  setAttribute(name, value) {
    this.#props.set(name, value)
  }
  getAttribute(name) {
    return this.#props.get(name) ?? null
  }
  getAttributeNames() {
    return [...this.#props.keys()]
  }
}

globalThis.CSSStyleSheet = MockCSSStyleSheet
globalThis.DocumentFragment = class DocumentFragment {
  children = []
  appendChild(child) {
    this.children.push(child)
    return child
  }
}

globalThis.customElements = {
  define(tag, cls) {
    registry.set(tag, cls)
  },
  get(tag) {
    return registry.get(tag)
  },
}

globalThis.document = {
  createElement(_tag) {
    return new MockElement()
  },
}

globalThis.fetch = vi.fn()
const { Ref } = await import('../tools/node.js')

describe('Ref', () => {
  beforeEach(() => {
    registry.clear()
    vi.restoreAllMocks()
  })

  describe('config validation', () => {
    it('throws when tag is missing', () => {
      expect(() => Ref.register({ dotAlias: ['btn'] })).toThrow(TypeError)
    })
    it('throws when dotAlias is missing', () => {
      expect(() => Ref.register({ tag: 'my-el' })).toThrow(TypeError)
    })
    it('throws when dotAlias is empty', () => {
      expect(() => Ref.register({ tag: 'my-el', dotAlias: [] })).toThrow(TypeError)
    })
    it('throws when tag has no hyphen', () => {
      expect(() => Ref.register({ tag: 'myel', dotAlias: ['x'] })).toThrow(TypeError)
    })
  })

  describe('registration', () => {
    it('defines the element and returns the class', () => {
      const cls = Ref.register({ tag: 'reg-test', dotAlias: ['base'] })
      expect(cls).toBeDefined()
      expect(registry.get('reg-test')).toBe(cls)
    })
    it('warns and returns existing class for duplicate tag', () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const first = Ref.register({ tag: 'dup-test', dotAlias: ['a'] })
      const second = Ref.register({ tag: 'dup-test', dotAlias: ['b'] })
      expect(second).toBe(first)
      expect(warnSpy).toHaveBeenCalledOnce()
    })
  })

  describe('light DOM mode', () => {
    it('applies base dotAlias on connectedCallback', () => {
      const cls = Ref.register({ tag: 'light-base', dotAlias: ['card', 'panel'] })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.classList.contains('card')).toBe(true)
      expect(instance.classList.contains('panel')).toBe(true)
    })
    it('does not create a shadow root', () => {
      const cls = Ref.register({ tag: 'light-no-shadow', dotAlias: ['x'] })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.shadowRoot).toBeNull()
    })
  })

  describe('shadow DOM mode', () => {
    it('creates a shadow root with slot', () => {
      const cls = Ref.register({ tag: 'shadow-slot', dotAlias: ['wrap'], mode: 'shadow' })
      const instance = new cls()
      instance.connectedCallback()
      const shadow = instance.shadowRoot
      expect(shadow).toBeTruthy()
      expect(shadow.children.length).toBe(1)
      const wrapper = shadow.children[0]
      expect(wrapper.classList.contains('wrap')).toBe(true)
      expect(wrapper.children.length).toBe(1)
    })
    it('adopts stylesheets from styles config', async () => {
      const mockResponse = {
        ok: true,
        headers: { get: () => 'text/css' },
        text: () => Promise.resolve('.x { color: red }'),
      }
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse)
      const cls = Ref.register({
        tag: 'shadow-styles',
        dotAlias: ['styled'],
        mode: 'shadow',
        styles: ['/path/to/style.css'],
      })
      const instance = new cls()
      instance.connectedCallback()
      await vi.waitFor(() => {
        expect(instance.shadowRoot.adoptedStyleSheets.length).toBe(1)
      })
    })
  })

  describe('shadow DOM idempotency', () => {
    it('does not re-create shadow root on second connectedCallback', () => {
      // Line 157: exercises early return when shadowRoot already exists
      const cls = Ref.register({ tag: 'shadow-idem', dotAlias: ['si'], mode: 'shadow' })
      const instance = new cls()
      instance.connectedCallback()
      const firstShadow = instance.shadowRoot
      instance.connectedCallback()
      expect(instance.shadowRoot).toBe(firstShadow)
      expect(firstShadow.children.length).toBe(1)
    })
  })

  describe('attribute forwarding', () => {
    it('handles unprefixed props', () => {
      const cls = Ref.register({
        tag: 'attr-unprefix',
        dotAlias: ['base'],
        attributes: [{ name: 'variant' }],
      })
      const instance = new cls()
      instance.connectedCallback()
      instance.attributeChangedCallback('variant', null, 'error')
      expect(instance.classList.contains('error')).toBe(true)
    })
    it('handles prefixed props', () => {
      const cls = Ref.register({
        tag: 'attr-prefix',
        dotAlias: ['base'],
        attributes: [{ name: 'align', prefix: true }],
      })
      const instance = new cls()
      instance.connectedCallback()
      instance.attributeChangedCallback('align', null, 'center')
      expect(instance.classList.contains('align-center')).toBe(true)
    })
    it('handles boolean props', () => {
      const cls = Ref.register({
        tag: 'attr-bool',
        dotAlias: ['base'],
        attributes: [{ name: 'inverted', boolean: true }],
      })
      const instance = new cls()
      instance.connectedCallback()
      instance.attributeChangedCallback('inverted', null, '')
      expect(instance.classList.contains('inverted')).toBe(true)
      instance.attributeChangedCallback('inverted', '', null)
      expect(instance.classList.contains('inverted')).toBe(false)
    })
    it('swaps dotAlias when attribute value changes', () => {
      const cls = Ref.register({
        tag: 'attr-swap',
        dotAlias: ['base'],
        attributes: [{ name: 'size', prefix: true }],
      })
      const instance = new cls()
      instance.connectedCallback()
      instance.attributeChangedCallback('size', null, 'sm')
      expect(instance.classList.contains('size-sm')).toBe(true)
      instance.attributeChangedCallback('size', 'sm', 'lg')
      expect(instance.classList.contains('size-sm')).toBe(false)
      expect(instance.classList.contains('size-lg')).toBe(true)
    })
    it('queues changes before connectedCallback and flushes after', () => {
      const cls = Ref.register({
        tag: 'attr-queue',
        dotAlias: ['base'],
        attributes: [{ name: 'tone' }],
      })
      const instance = new cls()
      instance.attributeChangedCallback('tone', null, 'warm')
      expect(instance.classList.contains('warm')).toBe(false)
      instance.connectedCallback()
      expect(instance.classList.contains('warm')).toBe(true)
    })
    it('throws for unknown attribute after connected', () => {
      // Line 202: exercises throw when attributeConfig is not in keyMap
      const cls = Ref.register({
        tag: 'attr-unknown',
        dotAlias: ['base'],
        attributes: [{ name: 'size' }],
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(() =>
        instance.attributeChangedCallback('nonexistent', null, 'val'),
      ).toThrow(/"nonexistent" attribute blank/)
    })

    it('throws when wrapper is null in shadow mode', () => {
      // Line 205: pre-set shadowRoot so #initShadow returns early,
      // leaving #wrapper null when #flushQueue calls #setAttribute
      const cls = Ref.register({
        tag: 'attr-nowrap',
        dotAlias: ['nw'],
        mode: 'shadow',
        attributes: [{ name: 'tone' }],
      })
      const instance = new cls()
      instance.attributeChangedCallback('tone', null, 'warm')
      instance.attachShadow({ mode: 'open' })
      expect(() => instance.connectedCallback()).toThrow(
        /Target unable to changes attribute/,
      )
    })

    it('applies attribute dotAlias to wrapper in shadow mode', () => {
      const cls = Ref.register({
        tag: 'attr-shadow',
        dotAlias: ['wrap'],
        mode: 'shadow',
        attributes: [{ name: 'color' }],
      })
      const instance = new cls()
      instance.connectedCallback()
      instance.attributeChangedCallback('color', null, 'blue')
      const wrapper = instance.shadowRoot.children[0]
      expect(wrapper.classList.contains('blue')).toBe(true)
      expect(instance.classList.contains('blue')).toBe(false)
    })
  })

  describe('observedAttributes', () => {
    it('returns list of attribute names from config', () => {
      const cls = Ref.register({
        tag: 'obs-attrs',
        dotAlias: ['base'],
        attributes: [{ name: 'size' }, { name: 'variant', prefix: true }],
      })
      expect(cls.observedAttributes).toEqual(['size', 'variant'])
    })

    it('returns empty array when no attributes configured', () => {
      const cls = Ref.register({ tag: 'obs-none', dotAlias: ['base'] })
      expect(cls.observedAttributes).toEqual([])
    })
  })

  describe('attachStyles edge cases', () => {
    it('does not adopt stylesheet when fetch returns text/html', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => 'text/html' },
        text: () => Promise.resolve('<html></html>'),
      })
      const cls = Ref.register({
        tag: 'style-html',
        dotAlias: ['s'],
        mode: 'shadow',
        styles: ['/bad.html'],
      })
      const instance = new cls()
      instance.connectedCallback()
      await vi.waitFor(() => {
        expect(errorSpy).toHaveBeenCalled()
      })
      expect(instance.shadowRoot.adoptedStyleSheets.length).toBe(0)
    })

    it('does not adopt stylesheet when fetch response is not ok', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: false,
        headers: { get: () => 'text/css' },
        text: () => Promise.resolve(''),
      })
      const cls = Ref.register({
        tag: 'style-notok',
        dotAlias: ['s'],
        mode: 'shadow',
        styles: ['/fail.css'],
      })
      const instance = new cls()
      instance.connectedCallback()
      await vi.waitFor(() => {
        expect(errorSpy).toHaveBeenCalled()
      })
      expect(instance.shadowRoot.adoptedStyleSheets.length).toBe(0)
    })

    it('does not adopt stylesheet when fetch throws', async () => {
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      globalThis.fetch = vi.fn().mockRejectedValue(new Error('network error'))
      const cls = Ref.register({
        tag: 'style-throw',
        dotAlias: ['s'],
        mode: 'shadow',
        styles: ['/error.css'],
      })
      const instance = new cls()
      instance.connectedCallback()
      await vi.waitFor(() => {
        expect(errorSpy).toHaveBeenCalled()
      })
      expect(instance.shadowRoot.adoptedStyleSheets.length).toBe(0)
    })

    it('handles null content-type header gracefully', async () => {
      // Line 43: exercises `?? ''` when headers.get() returns null
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      globalThis.fetch = vi.fn().mockResolvedValue({
        ok: true,
        headers: { get: () => null },
        text: () => Promise.resolve('.ok { color: green }'),
      })
      const cls = Ref.register({
        tag: 'style-nullct',
        dotAlias: ['nct'],
        mode: 'shadow',
        styles: ['/null-ct.css'],
      })
      const instance = new cls()
      instance.connectedCallback()
      await vi.waitFor(() => {
        expect(instance.shadowRoot.adoptedStyleSheets.length).toBe(1)
      })
    })

    it('uses cached stylesheet on second load', async () => {
      const mockResponse = {
        ok: true,
        headers: { get: () => 'text/css' },
        text: () => Promise.resolve('.cached { color: blue }'),
      }
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse)
      const cls1 = Ref.register({
        tag: 'style-cache1',
        dotAlias: ['c1'],
        mode: 'shadow',
        styles: ['/cached.css'],
      })
      const i1 = new cls1()
      i1.connectedCallback()
      await vi.waitFor(() => {
        expect(i1.shadowRoot.adoptedStyleSheets.length).toBe(1)
      })
      const cls2 = Ref.register({
        tag: 'style-cache2',
        dotAlias: ['c2'],
        mode: 'shadow',
        styles: ['/cached.css'],
      })
      const i2 = new cls2()
      i2.connectedCallback()
      await vi.waitFor(() => {
        expect(i2.shadowRoot.adoptedStyleSheets.length).toBe(1)
      })
      expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    })
  })

  describe('Ref.create', () => {
    beforeEach(() => {
      globalThis.document = {
        createElement(_tag) {
          return new MockElement()
        },
        querySelector() {
          return null
        },
        querySelectorAll() {
          return []
        },
        body: new MockElement(),
      }
    })

    it('registers and appends element to body when no container found', () => {
      const node = Ref.create({ tag: 'create-body', dotAlias: ['cb'] })
      expect(node).toBeTruthy()
      expect(globalThis.document.body.children.length).toBe(1)
    })

    it('returns existing element if already in DOM', () => {
      const existing = new MockElement()
      globalThis.document.querySelector = (sel) =>
        sel === 'create-existing' ? existing : null
      const node = Ref.create({ tag: 'create-existing', dotAlias: ['ce'] })
      expect(node).toBe(existing)
    })

    it('returns null when register returns falsy', () => {
      const first = Ref.create({ tag: 'create-dup', dotAlias: ['cd'] })
      expect(first).toBeTruthy()
      // register returns existing class (truthy) for duplicates, so create should still work
      globalThis.document.querySelector = () => null
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const second = Ref.create({ tag: 'create-dup', dotAlias: ['cd2'] })
      expect(second).toBeTruthy()
      warnSpy.mockRestore()
    })

    it('appends to container when findContainer matches', () => {
      const containerEl = new MockElement()
      const styleNode = { textContent: 'appendcontainer.module.css' }
      containerEl.children = []
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({ tag: 'ref-appendcontainer', dotAlias: ['append-container'] })
      expect(node).toBeTruthy()
      expect(containerEl.children.length).toBe(1)
    })
  })

  describe('findContainer', () => {
    beforeEach(() => {
      globalThis.document = {
        createElement(_tag) {
          return new MockElement()
        },
        querySelector() {
          return null
        },
        querySelectorAll() {
          return []
        },
        body: new MockElement(),
      }
    })

    it('returns null when no containers exist', () => {
      globalThis.document.querySelectorAll = () => []
      const node = Ref.create({ tag: 'find-empty', dotAlias: ['fe'] })
      expect(node).toBeTruthy()
      expect(globalThis.document.body.children.length).toBe(1)
    })

    it('matches container by tag-derived name', () => {
      const containerEl = new MockElement()
      const styleNode = { textContent: 'tagmatch.module.css' }
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({ tag: 'ref-tagmatch', dotAlias: ['tag-match'] })
      expect(node).toBeTruthy()
      expect(containerEl.children.length).toBe(1)
    })

    it('matches container by class name', () => {
      const containerEl = new MockElement()
      const styleNode = { textContent: 'classname.module.css' }
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({ tag: 'ref-other', dotAlias: ['class-name'] })
      expect(node).toBeTruthy()
      expect(containerEl.children.length).toBe(1)
    })

    it('matches container by style path', () => {
      const containerEl = new MockElement()
      const styleNode = { textContent: '/css/components/widget.module.css' }
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({
        tag: 'ref-stylepath',
        dotAlias: ['sp'],
        styles: ['/css/components/widget.module.css'],
      })
      expect(node).toBeTruthy()
      expect(containerEl.children.length).toBe(1)
    })

    it('skips nullish style nodes in container', () => {
      // Line 91: exercises `node ?? ''` when a style node is nullish
      const containerEl = new MockElement()
      containerEl.querySelectorAll = () => [null, { textContent: 'skipnull.module.css' }]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({ tag: 'ref-skipnull', dotAlias: ['skip-null'] })
      expect(node).toBeTruthy()
      expect(containerEl.children.length).toBe(1)
    })

    it('continues when style path does not match', () => {
      // Line 96: exercises false branch of text.includes(path)
      const containerEl = new MockElement()
      const styleNode = { textContent: 'other-component.module.css' }
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({
        tag: 'ref-pathmiss',
        dotAlias: ['pm'],
        styles: ['/no/match.css'],
      })
      expect(node).toBeTruthy()
      // Falls through to body since no container matched
      expect(globalThis.document.body.children.length).toBe(1)
    })

    it('returns null when no style nodes match', () => {
      const containerEl = new MockElement()
      const styleNode = { textContent: 'unrelated.module.css' }
      containerEl.querySelectorAll = () => [styleNode]
      globalThis.document.querySelectorAll = (sel) =>
        sel === 'div[aria-label]' ? [containerEl] : []
      const node = Ref.create({ tag: 'ref-nomatch', dotAlias: ['no-match'] })
      expect(node).toBeTruthy()
      expect(globalThis.document.body.children.length).toBe(1)
    })
  })

  describe('semantic element config', () => {
    it('sets role from element option', () => {
      const cls = Ref.register({
        tag: 'sem-button',
        dotAlias: ['btn'],
        element: 'button',
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.getAttribute('role')).toBe('button')
    })
    it('sets navigation role for nav element', () => {
      const cls = Ref.register({
        tag: 'sem-nav',
        dotAlias: ['nav'],
        element: 'nav',
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.getAttribute('role')).toBe('navigation')
    })
  })

  describe('template support', () => {
    beforeEach(() => {
      globalThis.document = {
        createElement(_tag) {
          return new MockElement()
        },
        querySelector() {
          return null
        },
        querySelectorAll() {
          return []
        },
        body: new MockElement(),
      }
    })

    it('calls template function on connectedCallback in light mode', () => {
      let callCount = 0
      let calledWith = null
      const templateFn = (host) => {
        callCount++
        calledWith = host
        return new DocumentFragment()
      }
      const cls = Ref.register({
        tag: 'tmpl-light',
        dotAlias: ['base'],
        template: templateFn,
      })
      const instance = new cls()
      expect(callCount).toBe(0)
      instance.connectedCallback()
      expect(callCount).toBe(1)
      expect(calledWith).toBe(instance)
    })

    it('calls template function on connectedCallback in shadow mode', () => {
      let callCount = 0
      let calledWith = null
      const templateFn = (host) => {
        callCount++
        calledWith = host
        return new DocumentFragment()
      }
      const cls = Ref.register({
        tag: 'tmpl-shadow',
        dotAlias: ['base'],
        mode: 'shadow',
        template: templateFn,
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(callCount).toBe(1)
      expect(calledWith).toBe(instance)
    })

    it('does not call template when none is provided', () => {
      const cls = Ref.register({
        tag: 'tmpl-none',
        dotAlias: ['base'],
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.classList.contains('base')).toBe(true)
    })

    it('skips template application when return is not a DocumentFragment', () => {
      const templateFn = vi.fn(() => 'not a fragment')
      const cls = Ref.register({
        tag: 'tmpl-invalid',
        dotAlias: ['base'],
        template: templateFn,
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(templateFn).toHaveBeenCalledOnce()
      expect(instance.classList.contains('base')).toBe(true)
    })

    it('appends fragment to host in light mode', () => {
      const fragment = new DocumentFragment()
      const child = new MockElement()
      child.tagName = 'SPAN'
      fragment.appendChild(child)

      const cls = Ref.register({
        tag: 'tmpl-append',
        dotAlias: ['base'],
        template: () => fragment,
      })
      const instance = new cls()
      instance.connectedCallback()
      expect(instance.children.length).toBeGreaterThan(0)
    })
  })
})
