import { PublishIcon } from '@sanity/icons/Publish'
import type { Tool } from 'sanity'
import { Drafts } from './Drafts'

/** La voce «Bozze da pubblicare» dello Studio. */
export const draftsTool: Tool = {
    name: 'bozze',
    title: 'Bozze da pubblicare',
    icon: PublishIcon,
    component: Drafts,
}
