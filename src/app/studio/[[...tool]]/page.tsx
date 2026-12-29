import { NextStudio } from 'next-sanity/studio'
import config from '../../../../sanity.config'

export const dynamic = 'force-static'

// Fuori da Google, e misure giuste sul telefono
export { metadata, viewport } from 'next-sanity/studio'

// Niente riquadri intorno: le finestre dello Studio si aprono fuori, e resterebbero coperte
export default function StudioPage() {
    return <NextStudio config={config} />
}
