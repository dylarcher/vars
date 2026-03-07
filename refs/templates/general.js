import {
  frag, h, slot, nativeSlot, svgPath, svgSpinner,
  CHECKMARK_D, CHEVRON_DOWN_D, CLOSE_D,
} from './helpers.js'

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const general = {
  // --- Simple components ---

  'ref-alert'(host) {
    const variant = host.getAttribute('variant') ?? 'info'
    const type = host.getAttribute('type') ?? 'toast'
    return frag(
      h('div', `messagecontainer ${variant}`,
        h('span', 'alerticon',
          h('span', 'icon size-small',
            h('span', 'iconcontainer', svgPath(CHECKMARK_D)),
          ),
        ),
        slot(),
      ),
      h('span', 'removeicon',
        h('span', 'icon size-small',
          h('span', 'iconcontainer', svgPath(CLOSE_D)),
        ),
      ),
    )
  },

  'ref-alert-shadow'(host) {
    const variant = host.getAttribute('variant') ?? 'info'
    return frag(
      h('div', `messagecontainer ${variant}`,
        h('span', 'alerticon',
          h('span', 'icon size-small',
            h('span', 'iconcontainer', svgPath(CHECKMARK_D)),
          ),
        ),
        nativeSlot(),
      ),
      h('span', 'removeicon',
        h('span', 'icon size-small',
          h('span', 'iconcontainer', svgPath(CLOSE_D)),
        ),
      ),
    )
  },

  'ref-badge'(_host) {
    return frag(
      h('span', 'shelf',
        h('span', 'content', slot()),
        h('button', { class: 'closebutton', 'aria-label': 'Remove' },
          h('span', 'icon size-small',
            h('span', 'iconcontainer', svgPath(CLOSE_D)),
          ),
        ),
      ),
    )
  },

  'ref-button'(_host) {
    return frag(
      h('span', 'buttonskeleton'),
      h('span', 'semi-bold', slot()),
      h('span', 'iconplaceholder'),
    )
  },

  'ref-horizontal-line'(_host) {
    return frag()
  },

  'ref-hotkeys'(_host) {
    return frag(slot())
  },

  'ref-link'(_host) {
    return frag(
      h('a', { class: 'body', href: '#' }, slot()),
    )
  },

  'ref-logo'(_host) {
    return frag(
      h('span', 'logocontainer', slot()),
    )
  },

  'ref-shadow'(_host) {
    return frag(slot())
  },

  'ref-spinner'(_host) {
    return frag(
      h('span', 'spinner-container', svgSpinner()),
    )
  },

  'ref-tag'(_host) {
    return frag(h('span', 'body', slot()))
  },

  'ref-pager'(_host) {
    return frag(
      h('div', 'pagercontent',
        h('button', { 'aria-label': 'Previous' },
          svgPath('M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z'),
        ),
        slot(),
        h('button', { 'aria-label': 'Next' },
          svgPath('M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z'),
        ),
      ),
    )
  },

  // --- Complex components ---

  'ref-drawer'(_host) {
    return frag(
      h('div', 'client-area',
        h('div', 'contentroot',
          h('div', 'header-container',
            h('div', 'header',
              h('span', 'header-title'),
              h('button', { class: 'close-button', 'aria-label': 'Close' },
                h('span', 'icon size-small',
                  h('span', 'iconcontainer', svgPath(CLOSE_D)),
                ),
              ),
            ),
          ),
          h('div', 'content-container',
            h('div', 'content', slot()),
          ),
          h('div', 'footer-container',
            h('div', 'footer'),
          ),
        ),
      ),
    )
  },

  'ref-menu'(_host) {
    return frag(
      h('div', 'group',
        h('div', 'item', document.createTextNode('Menu item 1')),
        h('div', 'item', document.createTextNode('Menu item 2')),
        h('div', 'item', document.createTextNode('Menu item 3')),
      ),
    )
  },

  'ref-menu-button'(_host) {
    return frag(
      h('button', { class: 'buttonplaceholder small', role: 'button' }, slot()),
      h('div', 'menucontainer',
        h('div', 'menu'),
      ),
    )
  },

  'ref-modal'(_host) {
    return frag(
      h('div', 'contentroot',
        h('div', 'header-container',
          h('div', 'header',
            h('span', 'header-title', document.createTextNode('Modal Title')),
            h('button', { class: 'close-button', 'aria-label': 'Close' },
              h('span', 'icon size-small',
                h('span', 'iconcontainer', svgPath(CLOSE_D)),
              ),
            ),
          ),
          h('div', 'shadow'),
        ),
        h('div', 'content-container',
          h('div', 'content', slot()),
          h('div', 'footer-container',
            h('div', 'shadow'),
            h('div', 'footer'),
          ),
        ),
      ),
    )
  },

  'ref-overlay'(_host) {
    return frag(
      h('div', 'overlaysurface', slot()),
    )
  },

  'ref-sidebar-nav'(_host) {
    const list = document.createElement('ul')
    for (const [i, text] of ['Dashboard', 'Settings', 'Profile'].entries()) {
      const li = document.createElement('li')
      li.className = i === 0 ? 'item active' : 'item'
      li.appendChild(document.createTextNode(text))
      list.appendChild(li)
    }
    return frag(list)
  },

  'ref-tabbed-container'(_host) {
    return frag(
      h('div', 'tabpanel',
        h('div', 'tab-panel-content',
          h('div', 'body', slot()),
        ),
      ),
    )
  },

  'ref-table'(_host) {
    /** @type {{ (text:Record<string,string>|string):HTMLElement }} */
    const header = (text) => h('div', 'tablecolumnheader',
      h('div', 'cell-outer-content',
        h('div', 'cell-inner-content',
          h('span', 'semibold', document.createTextNode(`$${text}`)),
        ),
      ),
    )
    /** @type {{ (text:Record<string,string>|string):HTMLElement }} */
    const cell = (text) => h('div', 'tablecell',
      h('div', 'cell-outer-content',
        h('div', 'cell-inner-content', document.createTextNode(`$${text}`)),
      ),
    )
    const innertable = h('div', 'innertable',
      header('Name'), header('Value'), header('Status'),
      cell('Item A'), cell('100'), cell('Active'),
    )
    innertable.style.gridTemplateColumns = 'repeat(3, 1fr)'
    return frag(
      h('div', 'stack',
        h('div', 'table-container',
          h('div', 'scroll-indicator left'),
          h('div', 'scroll-indicator right'),
          innertable,
        ),
      ),
    )
  },

  'ref-tabset'(_host) {
    /** @type {{ (text:Record<string,string>|string,sselected:boolean):HTMLElement }} */
    const makeTab = (text, selected) => {
      const content = h('span', 'content', document.createTextNode(`$${text}`))
      const hotspot = h('button', 'hotspot', content)
      return h('div', selected ? 'tab selected' : 'tab', hotspot)
    }
    const tab1 = makeTab('Tab 1', true)
    const tab2 = makeTab('Tab 2', false)
    const tab3 = makeTab('Tab 3', false)
    const indicator = h('div', 'indicator')
    const tabs = [tab1, tab2, tab3]

    //? Light interactivity: click tab to toggle selected
    for (const tab of tabs) {
      tab.querySelector('.hotspot')?.addEventListener('click', () => {
        for (const sibling of tabs) sibling.classList.remove('selected')
        tab.classList.add('selected')
      })
    }

    return frag(
      h('div', 'leftoverflowindicator'),
      h('div', 'scrollarea',
        h('div', 'items', tab1, tab2, tab3, indicator),
      ),
      h('div', 'rightoverflowindicator'),
      h('div', 'clientarea', slot()),
    )
  },

  'ref-tooltip'(host) {
    const connector = h('div', 'tooltipconnector')
    const body = h('div', 'body', slot())

    //? Light interactivity: show on mouseenter, hide on mouseleave
    host.addEventListener('mouseenter', () => host.classList.add('visible'))
    host.addEventListener('mouseleave', () => host.classList.remove('visible'))

    return frag(body, connector)
  },
}
