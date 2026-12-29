import { EarthGlobeIcon } from '@sanity/icons/EarthGlobe'
import type { Tool } from 'sanity'
import { route } from 'sanity/router'
import { SiteMap } from './SiteMap'

/** La voce «Mappa» dello Studio. La scheda aperta sta nell'indirizzo, così funziona il tasto indietro. */
export const siteMapTool: Tool = {
    name: 'mappa',
    title: 'Mappa',
    icon: EarthGlobeIcon,
    component: SiteMap,
    router: route.create('/', [route.create('/:page')]),
}
