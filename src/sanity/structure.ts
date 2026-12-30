import type { StructureResolver } from 'sanity/structure'

// Il menu di Studio, diviso per a cosa serve la pagina. Ogni voce resta un
// elenco, anche per le pagine a documento unico: i loro ID non sono fissi, e
// un ID scritto qui aprirebbe un documento nuovo e vuoto.
export const GROUPS: { title: string; id: string; types: [type: string, title: string][] }[] = [
    {
        title: 'Pagine principali',
        id: 'main',
        types: [
            ['homePage', 'Home'],
            ['aboutPage', 'About'],
            ['contactPage', 'Contact'],
        ],
    },
    {
        title: 'Pillar',
        id: 'pillars',
        types: [
            ['proposalPage', 'Proposal Photography in Sicily'],
            ['guidePage', 'Getting Married in Sicily'],
        ],
    },
    {
        title: 'Landing ADS (non su Google)',
        id: 'ads',
        types: [
            ['adsLuxuryPage', 'Luxury Destination Wedding'],
            ['adsProposalPage', 'Proposal'],
            ['guideLandingPage', 'Guida gratuita'],
        ],
    },
]

export const COLLECTIONS: [type: string, title: string][] = [
    ['locationPage', 'Location'],
    ['proposalPlacePage', 'Proposal, luogo per luogo'],
    ['journalPost', 'Journal'],
    ['portfolioItem', 'Portfolio'],
    ['testimonial', 'Recensioni'],
]

export const SETTINGS: [type: string, title: string] = ['siteSettings', 'Impostazioni del sito']

const TYPE_TITLES = new Map([...GROUPS.flatMap((group) => group.types), ...COLLECTIONS, SETTINGS])

/** Il nome di un tipo nel menu dello Studio. */
export const typeTitle = (type: string) => TYPE_TITLES.get(type)
/** La sezione del menu in cui sta un tipo. */
export const typeSection = (type: string) => GROUPS.find((group) => group.types.some(([name]) => name === type))?.title ?? typeTitle(type) ?? type

export const structure: StructureResolver = (S) => {
    const placed = new Set([...GROUPS.flatMap((g) => g.types), ...COLLECTIONS].map(([type]) => type).concat(SETTINGS[0]))
    // Un tipo nuovo che nessuno ha messo in un gruppo compare in fondo, non sparisce.
    const others = S.documentTypeListItems().filter((item) => !placed.has(item.getId() ?? ''))

    return S.list()
        .id('content')
        .title('Contenuti')
        .items([
            ...GROUPS.map((group) =>
                S.listItem()
                    .id(group.id)
                    .title(group.title)
                    .child(
                        S.list()
                            .id(group.id)
                            .title(group.title)
                            .items(group.types.map(([type, title]) => S.documentTypeListItem(type).title(title)))
                    )
            ),
            S.divider(),
            ...COLLECTIONS.map(([type, title]) => S.documentTypeListItem(type).title(title)),
            S.divider(),
            S.documentTypeListItem(SETTINGS[0]).title(SETTINGS[1]),
            ...others,
        ])
}
