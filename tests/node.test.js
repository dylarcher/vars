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
  appendChild(child) {
    this.children.push(child)
    return child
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
  #props = new Map()
  #shadow = null
  get shadowRoot() {
    return this.#shadow
  }
  attachShadow(_init) {
    this.#shadow = new MockShadowRoot()
    return this.#shadow
  }
  setAttribute(name, value) {
    this.#props.set(name, value)
  }
  getAttribute(name) {
    return this.#props.get(name) ?? null
  }
}

globalThis.CSSStyleSheet = MockCSSStyleSheet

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
})
