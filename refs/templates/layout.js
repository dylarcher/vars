// Layout components are pass-through — CSS targets the root element directly.
// Children are slotted naturally via light DOM.

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const layout = {}
