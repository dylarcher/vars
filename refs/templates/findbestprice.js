import {
  frag, h, slot, svgPath,
  ARROW_LEFT_D, SEARCH_D,
} from './helpers.js'

/** @type {Record<string, (host: HTMLElement) => DocumentFragment>} */
export const findbestprice = {
  'ref-action-bar'(_host) {
    return frag(
      h('div', 'actionbar', slot()),
      h('span', 'backtextmobile'),
    )
  },

  'ref-apple-map'(_host) {
    return frag(
      h('div', 'mapoverlay',
        h('div', 'mapoverlaybuttons'),
      ),
      h('div', 'mapoverlayskeleton'),
      h('div', { class: 'map-placeholder', style: 'min-height:400px;background:var(--color-bg-surface-muted);border-radius:0.5rem' }),
    )
  },
  'ref-back-button'(_host) {
    /** @type {{ (cls: Record<string,string>|string):HTMLElement }} */
    const icon = (cls) => h('span', cls,
      h('span', 'icon size-small',
        h('span', 'iconcontainer', svgPath(ARROW_LEFT_D)),
      ),
    )
    return frag(
      icon('backbuttondesktopicon'),
      icon('backbuttonmobileicon'),
      slot(),
    )
  },

  'ref-fbp-accordion'(host) {
    const button = h('button', { class: 'findbestpriceaccordionbutton', 'aria-label': 'Toggle accordion' },
      h('span', 'findbestpriceaccordionlabel'),
    )
    button.addEventListener('click', () => host.classList.toggle('open'))

    return frag(
      h('div', 'findbestpriceaccordionheader',
        h('span', null, h('label', null, slot())),
      ),
      button,
      h('div', 'findbestpriceaccordionlocationwrapper'),
      h('div', 'findbestpriceaccordioncontent'),
    )
  },

  'ref-fbp-search'(_host) {
    const input = h('input', {
      class: 'findbestpricetoolinput',
      type: 'search',
      placeholder: 'Search for a medication...',
    })
    const button = h('button', 'searchbarbutton',
      h('span', 'searchbarmagnifyingglass',
        h('span', 'icon size-small',
          h('span', 'iconcontainer', svgPath(SEARCH_D)),
        ),
      ),
      h('span', 'buttondesktopcontent', document.createTextNode('Search')),
      h('span', 'buttonmobilecontent',
        h('span', 'icon size-small',
          h('span', 'iconcontainer', svgPath(SEARCH_D)),
        ),
      ),
    )
    return frag(
      h('div', 'findbestpricetoolwrapper', input, button, h('div', 'searchautocomplete')),
    )
  },

  'ref-fbp-select'(_host) {
    return frag(slot())
  },

  'ref-google-map'(_host) {
    return frag(
      h('div', 'mapoverlay',
        h('div', 'mapoverlaybuttons'),
      ),
      h('div', { class: 'map-placeholder', style: 'min-height:400px;background:var(--color-bg-surface-muted)' }),
    )
  },

  'ref-pharmacy-card'(_host) {
    return frag(
      h('div', 'resultcardcontainer',
        slot(),
        h('div', 'pricecontainer',
          h('span', 'price', document.createTextNode('$--')),
          h('span', 'carat'),
        ),
      ),
    )
  },
}
