import { frag, h, slot } from './helpers.js'

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const brand = {
  'ref-icon'(host) {
    return frag(
      h('span', 'iconcontainer', slot()),
    )
  },

  'ref-illustration'(_host) {
    return frag(slot())
  },
}
