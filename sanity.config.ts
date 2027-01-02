'use client'

import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { schemaTypes } from './src/sanity/schemas'
import { onlyWhen } from './src/sanity/document-actions'
import { SINGLETON_TYPES, pagePath } from './src/sanity/page-paths'
import { draftsTool } from './src/sanity/drafts'
import { siteMapTool } from './src/sanity/site-map'
import { GROUPS, structure } from './src/sanity/structure'

const LANDING_TYPES = GROUPS.find(({ id }) => id === 'ads')!.types.map(([type]) => type)

export default defineConfig({
    name: 'default',
    title: 'Alex Cinisi Photography',

    // Ensure these are defined in your .env.local
    projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'th9rzv5a',
    dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',

    basePath: '/studio',

    plugins: [structureTool({ structure })],
    tools: [siteMapTool, draftsTool],

    schema: {
        types: schemaTypes,
    },

    document: {
        // Storie, location, foto e recensioni: prima «Unpublish», poi «Delete».
        // Pagine uniche: mai «Delete» né «Duplicate», che farebbe due pagine dove il sito
        // ne legge una. «Unpublish» resta solo sulle landing.
        actions: (prev, { schemaType }) => {
            if (!SINGLETON_TYPES.includes(schemaType)) {
                return prev.map((action) => (action.action === 'delete' ? onlyWhen('unpublished', action) : action))
            }
            const landing = LANDING_TYPES.includes(schemaType)
            const hidden = ['duplicate', 'delete', ...(landing ? [] : ['unpublish'])]
            return prev
                .filter(({ action }) => !action || !hidden.includes(action))
                // Senza una versione pubblicata, «Discard changes» cancella l'unica copia
                .map((action) => (action.action === 'discardChanges' ? onlyWhen('published', action) : action))
        },

        // Le pagine uniche non stanno nemmeno nel «+» in alto. Dal loro elenco si possono ancora
        // creare: la Guida gratuita, per esempio, un documento non l'ha mai avuto.
        newDocumentOptions: (prev, { creationContext }) =>
            creationContext.type === 'global'
                ? prev.filter(({ templateId }) => !SINGLETON_TYPES.includes(templateId))
                : prev,

        productionUrl: async (prev, { document }) => {
            const path = pagePath(document._type, (document.slug as { current?: string } | undefined)?.current)
            return path ? `https://alexcinisiphotography.com${path}` : prev
        },
    },
})
