import { brand } from './brand.js'
import { findbestprice } from './findbestprice.js'
import { forms } from './forms.js'
import { general } from './general.js'
import { layout } from './layout.js'
import { typography } from './typography.js'

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const templates = {
  ...brand,
  ...findbestprice,
  ...forms,
  ...general,
  ...layout,
  ...typography,
}
