/**
 * Create an element with optional classes, attributes, and children.
 * @param {string} tag
 * @param {Record<string, string> | string | null} [props] - class string or { class, ...attrs }
 * @param  {...(Node | string)} children
 * @returns {HTMLElement}
 */
export function h(tag, props, ...children) {
  const element = document.createElement(tag)

  if (typeof props === 'string') {
    element.className = props
  } else if (props) {
    for (const [key, value] of Object.entries(props)) {
      if (key === 'class') element.className = value
      else element.setAttribute(key, value)
    }
  }

  for (const child of children) {
    if (typeof child === 'string') element.appendChild(document.createTextNode(child))
    else if (child) element.appendChild(child)
  }

  return element
}

/**
 * Create a DocumentFragment from nodes.
 * @param  {...Node} nodes
 * @returns {DocumentFragment}
 */
export function frag(...nodes) {
  const fragment = document.createDocumentFragment()
  for (const node of nodes) {
    if (node) fragment.appendChild(node)
  }
  return fragment
}

/**
 * Create a slot container for light DOM content projection.
 * @param {string} [className]
 * @returns {HTMLElement}
 */
export function slot(className) {
  const container = document.createElement('span')
  container.setAttribute('data-slot', '')
  if (className) container.className = className
  return container
}

/**
 * Create a native <slot> element for shadow DOM content projection.
 * @returns {HTMLSlotElement}
 */
export function nativeSlot() {
  return document.createElement('slot')
}

const SVG_NS = 'http://www.w3.org/2000/svg'

/**
 * Create an SVG element with a single path.
 * @param {string} d - path data
 * @param {string} [viewBox]
 * @returns {SVGElement}
 */
export function svgPath(d, viewBox = '0 0 24 24') {
  const element = document.createElementNS(SVG_NS, 'svg')
  element.setAttribute('viewBox', viewBox)
  element.setAttribute('fill', 'none')
  element.setAttribute('xmlns', SVG_NS)
  const path = document.createElementNS(SVG_NS, 'path')
  path.setAttribute('d', d)
  path.setAttribute('fill', 'currentColor')
  element.appendChild(path)
  return element
}

/**
 * Create a spinner SVG with a dashed circle.
 * @returns {SVGElement}
 */
export function svgSpinner() {
  const element = document.createElementNS(SVG_NS, 'svg')
  element.setAttribute('viewBox', '0 0 24 24')
  element.setAttribute('fill', 'none')
  element.setAttribute('xmlns', SVG_NS)
  const circle = document.createElementNS(SVG_NS, 'circle')
  circle.setAttribute('cx', '12')
  circle.setAttribute('cy', '12')
  circle.setAttribute('r', '10')
  circle.setAttribute('stroke', 'currentColor')
  circle.setAttribute('stroke-width', '3')
  circle.setAttribute('fill', 'none')
  circle.setAttribute('stroke-dasharray', '31.4 31.4')
  circle.setAttribute('stroke-linecap', 'round')
  element.appendChild(circle)
  return element
}

/**
 * Toggle a CSS class on focus/blur or custom event pairs.
 * @param {HTMLElement} element
 * @param {string} className
 * @param {string} [onEvent]
 * @param {string} [offEvent]
 */
export function stateToggle(element, className, onEvent = 'focus', offEvent = 'blur') {
  element.addEventListener(onEvent, () => element.classList.add(className))
  element.addEventListener(offEvent, () => element.classList.remove(className))
}

// Common SVG path data constants
export const CHECKMARK_D = 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z'
export const CHEVRON_DOWN_D = 'M7 10l5 5 5-5z'
export const ARROW_LEFT_D = 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z'
export const SEARCH_D = 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z'
export const CLOSE_D = 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z'
export const UPLOAD_D = 'M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z'
