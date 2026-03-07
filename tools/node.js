/** @typedef {object} RefAttributeConfig
 *  @property {string} name       - attribute name to observe
 *  @property {boolean} [prefix]  - true: class = `${name}-${value}`, false: class = `${value}`
 *  @property {boolean} [boolean] - true: presence adds class matching attribute name
 */

/** @typedef {object} RefElementConfig
 *  @property {string} tag               - custom element tag (must contain hyphen)
 *  @property {string[]} dotAlias          - base CSS dotAlias to apply
 *  @property {'light'|'shadow'} [mode]   - Ref mode (default: 'light')
 *  @property {string[]} [styles]         - CSS file paths (shadow mode only)
 *  @property {RefAttributeConfig[]} [attributes] - attribute-to-class mappings
 *  @property {string} [element]          - semantic element hint (sets role/aria)
 *  @property {(host: HTMLElement) => DocumentFragment} [template] - builds internal DOM
 */

/** @type {Record<string, string>} */
const ROLE_MAP = {
  article: 'article',
  aside: 'complementary',
  button: 'button',
  footer: 'contentinfo',
  header: 'banner',
  img: 'img',
  main: 'main',
  nav: 'navigation',
  section: 'region',
}

/** @type {Map<string, CSSStyleSheet>} */
const cache = new Map()

/**
 * Load and cache a CSSStyleSheet from a URL.
 * Returns the cached sheet if already loaded.
 * @param {string} url
 * @returns {Promise<CSSStyleSheet | null>}
 */
async function attachStyles(url) {
  const cached = cache.get(url)
  if (cached) return cached
  try {
    const response = await fetch(url)
    const kind = response.headers.get('content-type') ?? ''
    if (kind?.startsWith('text/html') || !response.ok)
      throw new Error(`Failed to load CSS stylesheet from path <${url}>`)
    const sheet = new CSSStyleSheet()
    await sheet.replace(await response.text())
    cache.set(url, sheet)
    return sheet
  } catch {
    return null
  }
}

/**
 * Resolve the class name for a given attribute config and value.
 * @param {RefAttributeConfig} attributeConfig
 * @param {string | null} value
 * @returns {string | null}
 */
function syncSelector({ boolean, name, prefix }, value) {
  switch (true) {
    case value === null:
      return null
    case prefix:
      return `${name}-${value}`
    case boolean:
      return name
    default:
      return value
  }
}

/**
 * Locate the div[aria-label] container whose style imports match the component.
 * Searches by: explicit style paths, class name, then tag-derived name.
 * @param {RefElementConfig} config
 * @returns {HTMLElement | null}
 */
function findContainer({ dotAlias, styles: cssPath, tag }) {
  /** @type {NodeListOf<HTMLElement>} */
  const containers = document.querySelectorAll('div[aria-label]')
  if (!containers.length) return null

  const className = dotAlias[0]?.replace(/-/g, '').toLowerCase()
  const tagName = tag.replace(/^ref-/, '').replace(/-/g, '').toLowerCase()

  for (const container of containers) {
    const embeddedStyles = container.querySelectorAll('style')
    for (const node of embeddedStyles) {
      const { textContent: text } = node ?? ''
      const check = [`${className}.module.css`, `${tagName}.module.css`]
      if (check.includes(text)) return container
      if (!cssPath?.length) continue
      for (const path of cssPath) {
        if (text.includes(path)) return container
      }
    }
  }

  return null
}

/**
 * Register a custom element from a declarative config.
 * @param {RefElementConfig} config
 * @returns {typeof HTMLElement}
 */
function register({ dotAlias, tag, attributes: attr, styles, element, mode: branch, template: tmpl }) {
  const present = customElements.get(tag)
  switch (true) {
    case !tag:
      throw new TypeError('Ref.create requires a "tag" prop')
    case !tag.includes('-'):
      throw new TypeError('Ref.create "tag" must contain a hyphen')
    case !Array.isArray(dotAlias):
      throw new TypeError('Ref.create "dotAlias" expects Array')
    case !dotAlias?.length:
      throw new TypeError('Ref.create "dotAlias" Array is empty')
    case !!present:
      console.warn(`Ref: "${tag}" already present; reverted`)
      return present
  }

  const styleRefs = styles ?? []
  const mode = branch ?? 'light'
  const block = element ?? null
  const propList = attr ?? []
  const aliases = dotAlias
  const template = tmpl ?? null

  /** @type {Map<string, RefAttributeConfig>} */
  const keyMap = new Map()
  for (const a of propList) {
    keyMap.set(a.name, a)
  }

  const Block = class extends HTMLElement {
    static get observedAttributes() {
      return propList.map(({ name }) => name)
    }

    /** @type {HTMLDivElement | null} */ #wrapper = null
    /** @type {Set<{property: string, [key: string]: string | null }>} */ #queue = new Set()
    #connected = false

    connectedCallback() {
      if (block) this.setAttribute('role', ROLE_MAP[block])

      if ('shadow' === mode) this.#initShadow()
      else this.classList.add(...aliases)

      if (template) this.#applyTemplate()

      this.#connected = true
      this.#flushQueue()
    }

    #applyTemplate() {
      const fragment = /** @type {Function} */ (template)(this)
      if (!(fragment instanceof DocumentFragment)) return

      if ('shadow' === mode) {
        const wrapper = this.#wrapper
        if (!wrapper) return
        wrapper.replaceChildren(fragment)
      } else {
        const children = [...this.childNodes]
        this.appendChild(fragment)
        const slot = this.querySelector('[data-slot]')
        if (slot) for (const child of children) slot.appendChild(child)
      }
    }

    #initShadow() {
      if (this.shadowRoot) return
      const wrapper = document.createElement('div')
      wrapper.classList.add(...aliases)

      this.#wrapper = wrapper
      wrapper.appendChild(document.createElement('slot'))

      const shadow = this.attachShadow({ mode: 'open' })
      shadow.appendChild(wrapper)

      if (styleRefs.length)
        Promise.all(styleRefs.map(attachStyles))
          .then((sheets) => {
            const css = /** @type {CSSStyleSheet[]} */ (sheets.filter(Boolean))
            if (!css?.length) throw new Error('Compiled empty stylesheets')
            const { adoptedStyleSheets: store = css } = shadow
            shadow.adoptedStyleSheets = [...new Set([...store, ...css])]
          })
          .catch(console.error)
    }

    /**
     * @param {string} property
     * @param {string | null} outdated
     * @param {string | null} updated
     */
    attributeChangedCallback(property, outdated, updated) {
      if (!this.#connected) this.#queue.add({ property, outdated, updated })
      else this.#setAttribute(property, outdated, updated)
    }

    #flushQueue() {
      for (const { property, outdated, updated } of this.#queue) {
        this.#setAttribute(property, outdated, updated)
      }
      this.#queue.clear()
    }

    /**
     * @param {string} property
     * @param {string | null} outdated
     * @param {string | null} updated
     */
    #setAttribute(property, outdated, updated) {
      const attributeConfig = keyMap.get(property)
      if (!attributeConfig) throw new Error(`"${property}" attribute blank`)

      const target = 'shadow' === mode ? this.#wrapper : this
      if (!target) throw new Error('Target unable to changes attribute(s)')

      const stale = syncSelector(attributeConfig, outdated)
      if (stale && outdated !== updated) target.classList.remove(stale)

      const fresh = syncSelector(attributeConfig, updated)
      if (fresh && updated !== outdated) target.classList.add(fresh)
    }
  }

  customElements.define(tag, Block)
  return Block
}

export const Ref = {
  /**
   * Register a custom element, upgrading any existing instances in the DOM.
   * Only creates and appends a new instance if none already exist.
   * @param {RefElementConfig} config
   * @returns {HTMLElement | null}
   */
  create(config) {
    const Constructor = register(config)
    /* v8 ignore next */
    if (!Constructor) return null

    const existing = /** @type {HTMLElement | null} */ (document.querySelector(config.tag))
    if (existing) return existing

    const node = document.createElement(config.tag)
    const wrapper = findContainer(config)

    if (wrapper) wrapper.appendChild(node)
    else document.body?.appendChild(node)

    return node
  },
  register,
}
