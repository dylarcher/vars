import {
  frag, h, slot, svgPath, stateToggle,
  CHECKMARK_D, CHEVRON_DOWN_D, CLOSE_D, SEARCH_D, UPLOAD_D,
} from './helpers.js'

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const forms = {
  'ref-checkbox'(host) {
    const input = /** @type {HTMLInputElement} */ (h('input', { class: 'input', type: 'checkbox' }))
    const icon = h('span', 'icon',
      h('span', 'icon-container', svgPath(CHECKMARK_D)),
    )
    const checkContainer = h('div', 'check-container', icon)
    const check = h('div', 'check', input, checkContainer)
    const label = h('div', 'label', h('label', null, slot()))

    // Light interactivity: toggle checked state
    input.addEventListener('change', () => {
      check.classList.toggle('checked', input.checked)
    })

    return frag(
      h('div', 'shelf', check, label),
    )
  },

  'ref-radio'(host) {
    const input = /** @type {HTMLInputElement} */ (h('input', { class: 'input', type: 'radio' }))
    const indicator = h('span', 'indicator')
    const dotContainer = h('div', 'dot-container', indicator)
    const dot = h('div', 'dot', input, dotContainer)
    const label = h('div', 'label', h('label', null, slot()))

    // Light interactivity: toggle selected state
    input.addEventListener('change', () => {
      dot.classList.toggle('selected', input.checked)
    })

    return frag(
      h('div', 'shelf', dot, label),
    )
  },

  'ref-textbox'(_host) {
    const input = h('input', { class: 'stylednativeinput', type: 'text' })
    stateToggle(input, 'focused')
    const overlay = h('div', 'overlay',
      h('span', 'prefix'),
      h('span', 'suffix'),
    )
    return frag(h('div', 'input-container', input, overlay))
  },

  'ref-textarea'(_host) {
    const textarea = document.createElement('textarea')
    textarea.className = 'stylednativeinput'
    textarea.rows = 3
    stateToggle(textarea, 'focused')
    const autosizer = h('div', 'styledautosizer')
    return frag(h('div', 'input-container', textarea, autosizer))
  },

  'ref-number-textbox'(_host) {
    const input = h('input', { class: 'stylednativeinput', type: 'number' })
    stateToggle(input, 'focused')
    const overlay = h('div', 'overlay',
      h('span', 'prefix'),
      h('span', 'suffix'),
    )
    return frag(h('div', 'input-container', input, overlay))
  },

  'ref-search-textbox'(_host) {
    return frag(
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(SEARCH_D)),
      ),
      h('input', { class: 'stylednativeinput', type: 'search', placeholder: 'Search...' }),
    )
  },

  'ref-telephone-textbox'(_host) {
    return frag(
      h('span', 'prefix', document.createTextNode('+1')),
      h('input', { class: 'stylednativeinput', type: 'tel', placeholder: '(555) 000-0000' }),
    )
  },

  'ref-dropdown'(_host) {
    const arrow = h('span', 'arrow',
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(CHEVRON_DOWN_D)),
      ),
    )
    const clear = h('span', 'clear',
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(CLOSE_D)),
      ),
    )
    const valueContainer = h('div', 'valuecontainer',
      h('div', 'placeholder', slot()),
    )
    const control = h('div', 'control',
      h('span', 'prefix'),
      valueContainer,
      h('span', 'suffix'),
      clear,
      arrow,
    )
    const menulist = h('div', 'menulist',
      h('div', 'option', h('div', 'content', document.createTextNode('Option 1'))),
      h('div', 'option', h('div', 'content', document.createTextNode('Option 2'))),
      h('div', 'option', h('div', 'content', document.createTextNode('Option 3'))),
    )
    return frag(control, h('div', 'menucontainer', h('div', 'menu', menulist)))
  },

  'ref-multiselect-dropdown'(_host) {
    const arrow = h('span', 'arrow',
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(CHEVRON_DOWN_D)),
      ),
    )
    const clear = h('span', 'clear',
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(CLOSE_D)),
      ),
    )
    const valueContainer = h('div', 'valuecontainer',
      h('div', 'placeholder', slot()),
    )
    const control = h('div', 'control',
      h('span', 'prefix'),
      valueContainer,
      h('span', 'suffix'),
      clear,
      arrow,
    )
    const menulist = h('div', 'menulist',
      h('div', 'option', h('div', 'content', document.createTextNode('Option 1'))),
      h('div', 'option', h('div', 'content', document.createTextNode('Option 2'))),
    )
    return frag(control, h('div', 'badge-container'), h('div', 'menucontainer', h('div', 'menu', menulist)))
  },

  'ref-file-upload'(_host) {
    return frag(
      h('div', 'upload-target-container',
        h('span', 'icon size-regular',
          h('span', 'iconcontainer', svgPath(UPLOAD_D)),
        ),
        slot(),
      ),
    )
  },

  'ref-checkbox-group'(_host) {
    return frag(
      h('div', 'label', document.createTextNode('Options')),
      h('div', 'group-container', h('div', 'stack', slot())),
    )
  },

  'ref-radio-group'(_host) {
    return frag(
      h('div', 'label', document.createTextNode('Options')),
      slot(),
    )
  },

  'ref-form'(_host) {
    return frag(slot())
  },

  'ref-input-alignment-container'(_host) {
    return frag(
      h('div', 'content', slot()),
    )
  },

  'ref-submit-button'(_host) {
    return frag(
      h('div', 'body',
        h('div', 'shelf',
          h('span', 'semibold', slot()),
        ),
      ),
    )
  },
}
