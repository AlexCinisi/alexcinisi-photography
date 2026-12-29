import { useCallback, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { ArrowLeftIcon } from '@sanity/icons/ArrowLeft'
import { ArrowRightIcon } from '@sanity/icons/ArrowRight'
import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle'
import { EditIcon } from '@sanity/icons/Edit'
import { LaunchIcon } from '@sanity/icons/Launch'
import { RefreshIcon } from '@sanity/icons/Refresh'
import { Badge, Box, Button, Card, Container, Dialog, Flex, Grid, Heading, Spinner, Stack, Text, type BadgeTone, type CardTone } from '@sanity/ui'
import { getPublishedId, useClient } from 'sanity'
import { IntentLink, useRouter, useRouterState } from 'sanity/router'
import { styled } from 'styled-components'
import { siteMapDocsQuery } from '@/lib/sanity/queries'
import type { SiteMapDocsQueryResult } from '@/lib/sanity/types.generated'
import { FOLDERS, PAGES, pagePath, pageType } from '../page-paths'
import { COLLECTIONS, GROUPS, SETTINGS } from '../structure'
import { findProblems, isBroken, readSite, type SitePage } from './read-site'

type Doc = SiteMapDocsQueryResult[number]

interface Reading {
    pages: SitePage[]
    docs: SiteMapDocsQueryResult
    at: Date
}

/** Una pagina del sito con il suo documento, se ne ha uno. */
interface MapPage extends SitePage {
    name: string
    doc?: Doc
    draft: boolean
    orphan: boolean
}

const TYPE_TITLES = new Map([...GROUPS.flatMap((group) => group.types), ...COLLECTIONS, SETTINGS])
// Le sezioni sono quelle del menu dello Studio; in fondo le pagine senza un documento
const SECTIONS: { title: string; types: (string | undefined)[] }[] = [
    ...GROUPS.map(({ title, types }) => ({ title, types: types.map(([type]) => type) })),
    ...COLLECTIONS.filter(([type]) => FOLDERS[type]).map(([type, title]) => ({ title, types: [type] })),
    { title: 'Altre pagine', types: [undefined] },
]

const typeSection = (type: string) => GROUPS.find((group) => group.types.some(([name]) => name === type))?.title ?? TYPE_TITLES.get(type) ?? type
const isDraft = (doc: Doc) => doc._id.startsWith('drafts.')
const docName = (doc: Doc) => doc.name || TYPE_TITLES.get(doc._type) || doc._type
const answer = (page: SitePage) => (page.status ? `errore ${page.status}` : 'non risponde')

function summary(all: MapPage[]) {
    const listed = all.filter((page) => page.inSitemap).length
    return `${listed} pagine per Google${all.length > listed ? ` e altre ${all.length - listed}` : ''}`
}

// L'ultima lettura resta finché la scheda del browser è aperta: tornando da un documento la
// Mappa si vede subito, mentre rilegge il sito.
let lastReading: Reading | null = null

function useReading() {
    const client = useClient({ apiVersion: '2025-02-19' })
    const [reading, setReading] = useState(lastReading)
    const [progress, setProgress] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    const read = useCallback(async () => {
        setError(null)
        setProgress('Leggo il sito…')
        try {
            const pageTypes = [...Object.keys(PAGES), ...Object.keys(FOLDERS)]
            const docs = await client.fetch(siteMapDocsQuery, { pageTypes }, { perspective: 'raw' })
            const pages = await readSite(window.location.origin, {
                extra: Object.values(PAGES),
                onProgress: (read, found) => setProgress(`Leggo il sito: ${read} pagine di ${found}`),
            })
            lastReading = { pages, docs, at: new Date() }
            setReading(lastReading)
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : String(reason))
        }
        setProgress(null)
    }, [client])

    useEffect(() => void read(), [read])
    return { reading, progress, error, read }
}

function toMapPages({ pages, docs }: Reading): MapPage[] {
    const drafts = new Set<string>(docs.filter(isDraft).map((doc) => getPublishedId(doc._id)))
    // Prima le bozze: se c'è anche il documento pubblicato vince lui, che è quello online
    const byPath = new Map([...docs.filter(isDraft), ...docs.filter((doc) => !isDraft(doc))].map((doc) => [pagePath(doc._type, doc.slug), doc]))
    const { orphans } = findProblems(pages)
    return pages.map((page) => {
        const doc = byPath.get(page.path)
        return {
            ...page,
            doc,
            name: pageName(page, doc),
            draft: !!doc && drafts.has(getPublishedId(doc._id)),
            orphan: orphans.includes(page),
        }
    })
}

function pageName(page: SitePage, doc?: Doc) {
    const type = pageType(page.path) ?? ''
    const title = TYPE_TITLES.get(type)
    if (doc?.name) return doc.name
    if (title && page.path === PAGES[type]) return title
    if (title && page.path === FOLDERS[type]) return `Elenco ${title}`
    return page.title.split(/\s[|–—]\s/)[0] || page.path
}

// Nell'indirizzo dello Studio una barra dividerebbe la pagina in due pezzi
const toParam = (path: string) => path.slice(1).replaceAll('/', '~') || 'home'
const fromParam = (param: unknown) => (typeof param === 'string' ? (param === 'home' ? '/' : `/${param.replaceAll('~', '/')}`) : null)

// Titoli con `role`, e non con h1 e h2: lo Studio carica anche il CSS del sito, che li colora
export function SiteMap() {
    const { reading, progress, error, read } = useReading()
    const { navigate } = useRouter()
    const openPath = fromParam(useRouterState((state) => state.page))
    const all = useMemo(() => (reading ? toMapPages(reading) : []), [reading])
    const open = useCallback((path: string) => navigate({ page: toParam(path) }), [navigate])
    const page = all.find(({ path }) => path === openPath)
    const sections = SECTIONS.map(({ title, types }) => ({ title, pages: all.filter(({ path }) => types.includes(pageType(path))) }))

    return (
        <Card height="fill" overflow="auto" tone="transparent">
            <Container width={4} paddingX={[3, 3, 4]} paddingY={[4, 4, 5]}>
                <Stack gap={[5, 5, 6]}>
                    <Flex align="center" gap={3}>
                        <Stack flex={1} gap={3}>
                            <Heading role="heading" aria-level={1} size={[1, 1, 2]}>Mappa del sito</Heading>
                            <Text muted size={1}>
                                {progress ?? (reading && `${summary(all)}. Letto alle ${reading.at.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}.`)}
                            </Text>
                        </Stack>
                        {progress && <Spinner muted />}
                        <Button icon={RefreshIcon} mode="ghost" text="Rileggi" disabled={!!progress} onClick={() => void read()} />
                    </Flex>

                    {error && (
                        <Card border padding={4} radius={3} tone="critical">
                            <Text size={1}>Non riesco a leggere il sito: {error}. Premi «Rileggi».</Text>
                        </Card>
                    )}

                    {reading && <Problems pages={all} docs={reading.docs} open={open} />}

                    {sections.filter((section) => section.pages.length).map((section) => (
                        <Stack as="section" key={section.title} gap={4}>
                            <Flex align="baseline" gap={2}>
                                <Heading role="heading" aria-level={2} size={1}>{section.title}</Heading>
                                <Text muted size={1}>{section.pages.length}</Text>
                            </Flex>
                            <Grid gridTemplateColumns={[1, 1, 2, 3, 4]} gap={[2, 2, 3, 4]}>
                                {section.pages.map((page) => <PageCard key={page.path} page={page} open={open} />)}
                            </Grid>
                        </Stack>
                    ))}
                </Stack>
            </Container>
            {page && <PageDetail page={page} all={all} open={open} close={() => navigate({})} />}
        </Card>
    )
}

// ---------- In cima: quello che chiede attenzione ----------

function Problems({ pages, docs, open }: { pages: MapPage[]; docs: SiteMapDocsQueryResult; open: (path: string) => void }) {
    const { broken, detours, hidden, orphans } = findProblems(pages)
    const name = (path: string) => pages.find((page) => page.path === path)!.name
    return (
        <Grid gridTemplateColumns={[1, 1, 1, 3]} gap={[2, 2, 3, 4]}>
            <Problem title="Link rotti" tone="critical" none="Ogni link nel testo porta a una pagina.">
                {broken.map(({ from, to }) => (
                    <Row key={from.path + to.path} title={to.path} note={`${answer(to)}, nel testo di ${name(from.path)}`} onClick={() => open(from.path)} />
                ))}
                {hidden.map((page) => (
                    <Row key={page.path} title={page.path} note={`nella sitemap, ma ${page.noindex ? 'dice a Google di non mostrarla' : page.redirectsTo ? `rimanda a ${page.redirectsTo}` : answer(page)}`} onClick={() => open(page.path)} />
                ))}
                {detours.map(({ from, to }) => (
                    <Row key={from.path + to.path} title={to.path} note={`funziona, ma rimanda a ${to.redirectsTo}: nel testo di ${name(from.path)}`} onClick={() => open(from.path)} />
                ))}
            </Problem>
            <Problem title="Pagine orfane" tone="caution" none="Ogni pagina è linkata nel testo di un'altra.">
                {orphans.map((page) => (
                    <Row key={page.path} title={name(page.path)} note="nessun'altra pagina la linka nel testo" onClick={() => open(page.path)} />
                ))}
            </Problem>
            <Problem title="Bozze aperte" tone="primary" none="Tutto quello che hai scritto è pubblicato.">
                {docs.filter(isDraft).map((doc) => (
                    <Row
                        key={doc._id}
                        title={docName(doc)}
                        note={`${doc._type === SETTINGS[0] ? '' : `${typeSection(doc._type)}, `}modificata il ${new Date(doc._updatedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`}
                        doc={doc}
                    />
                ))}
            </Problem>
        </Grid>
    )
}

function Problem({ title, tone, none, children }: { title: string; tone: CardTone & BadgeTone; none: string; children: ReactNode[][] | ReactNode[] }) {
    const count = children.flat().length
    return (
        <Card border padding={2} radius={3} tone={count ? tone : 'default'}>
            <Flex align="center" gap={2} padding={2}>
                <Box flex={1}><Text role="heading" aria-level={2} size={1} weight="semibold">{title}</Text></Box>
                {count ? <Badge tone={tone} fontSize={1}>{count}</Badge> : <Text size={2}><CheckmarkCircleIcon /></Text>}
            </Flex>
            {count ? <Stack gap={1}>{children}</Stack> : <Box padding={2}><Text muted size={1}>{none}</Text></Box>}
        </Card>
    )
}

/** Una riga che apre una scheda della Mappa o, con `doc`, il documento. */
function Row({ title, note, icon: Icon, doc, onClick }: { title: string; note?: string; icon?: ComponentType; doc?: Doc; onClick?: () => void }) {
    const content = (
        <Flex align="center" gap={3}>
            {Icon && <Text muted size={1}><Icon /></Text>}
            <Stack flex={1} gap={2}>
                <Text size={1} weight="medium">{title}</Text>
                {note && <Text muted size={1}>{note}</Text>}
            </Stack>
            {doc && <Text muted size={1}><EditIcon /></Text>}
        </Flex>
    )
    const style = { padding: 3, radius: 2, tone: 'inherit' } as const
    return doc ? (
        <Card as={IntentLink} data-as="a" {...style} intent="edit" params={{ id: getPublishedId(doc._id), type: doc._type }}>{content}</Card>
    ) : (
        <Card as="button" type="button" {...style} onClick={onClick}>{content}</Card>
    )
}

// ---------- Le schede ----------

function Tags({ page }: { page: MapPage }) {
    // Una pagina che non risponde e che nessuno linka è spenta, non rotta: sono le landing
    const off = isBroken(page) && !page.inSitemap && !page.linkedFrom.length
    const tags: [show: boolean, text: string, tone: BadgeTone][] = [
        [isBroken(page) && !off, answer(page), 'critical'],
        [off, 'Spenta', 'default'],
        [page.draft, 'Bozza aperta', 'primary'],
        [page.orphan, 'Orfana', 'caution'],
        [!!page.redirectsTo, `Rimanda a ${page.redirectsTo}`, 'default'],
        [!isBroken(page) && !page.redirectsTo && (page.noindex || !page.inSitemap), 'Non su Google', 'default'],
    ]
    const shown = tags.filter(([show]) => show)
    return shown.length ? <Flex gap={1} wrap="wrap">{shown.map(([, text, tone]) => <Badge key={text} tone={tone}>{text}</Badge>)}</Flex> : null
}

const Frame = styled.div`
    flex: none;
    width: 88px;
    aspect-ratio: 1;
    background: var(--card-muted-bg-color);
    img { display: block; width: 100%; height: 100%; object-fit: cover; }
    @media (min-width: 600px) { width: 100%; aspect-ratio: 4 / 3; }
`

function Photo({ photo }: { photo: NonNullable<SitePage['photo']> }) {
    const size = `w=640&h=480&fit=crop&crop=focalpoint&fp-x=${photo.x}&fp-y=${photo.y}&q=70&auto=format`
    return <Frame><img alt="" loading="lazy" src={`${photo.url}?${size}`} /></Frame>
}

function PageCard({ page, open }: { page: MapPage; open: (path: string) => void }) {
    return (
        <Card border overflow="hidden" radius={3}>
            <Flex direction={['row', 'row', 'column']} height="fill">
                <Card as="button" type="button" display="flex" flex={1} onClick={() => open(page.path)}>
                    <Flex direction={['row', 'row', 'column']} flex={1}>
                        {page.photo && <Photo photo={page.photo} />}
                        <Stack flex={1} gap={3} padding={3}>
                            <Text size={[1, 1, 2]} weight="semibold">{page.name}</Text>
                            <Text muted size={1}>{page.title.replace(/ \| Alex Cinisi Photography$/, '') || page.path}</Text>
                            {!isBroken(page) && <Text muted size={1}>{page.linkedFrom.length} link in entrata, {page.linksTo.length} in uscita</Text>}
                            <Tags page={page} />
                        </Stack>
                    </Flex>
                </Card>
                <Flex direction={['column', 'column', 'row']} justify="center" gap={1} padding={1}>
                    <Actions page={page} />
                </Flex>
            </Flex>
        </Card>
    )
}

function Actions({ page, text = false }: { page: MapPage; text?: boolean }) {
    const style = { mode: text ? 'ghost' : 'bleed', padding: 3 } as const
    return (
        <>
            {!isBroken(page) && (
                <Button {...style} as="a" href={page.path} target="_blank" rel="noopener" icon={LaunchIcon} title="Apri la pagina" aria-label={`Apri la pagina ${page.name}`} text={text ? 'Apri la pagina' : undefined} />
            )}
            {page.doc && (
                <Button {...style} as={IntentLink} intent="edit" params={{ id: getPublishedId(page.doc._id), type: page.doc._type }} icon={EditIcon} title="Modifica il testo" aria-label={`Modifica il testo di ${page.name}`} text={text ? 'Modifica il testo' : undefined} />
            )}
        </>
    )
}

function PageDetail({ page, all, open, close }: { page: MapPage; all: MapPage[]; open: (path: string) => void; close: () => void }) {
    const list = (paths: string[], icon: ComponentType) =>
        paths.map((path) => {
            const linked = all.find((other) => other.path === path)!
            return <Row key={path} icon={icon} title={linked.name} note={isBroken(linked) ? answer(linked) : linked.redirectsTo ? `rimanda a ${linked.redirectsTo}` : undefined} onClick={() => open(path)} />
        })
    return (
        <Dialog id="mappa-pagina" header={page.name} width={1} onClose={close} onClickOutside={close}>
            <Stack gap={5} padding={4} paddingTop={2}>
                <Stack gap={3}>
                    <Text muted size={1}>{page.path}</Text>
                    {page.title && <Text size={2}>{page.title}</Text>}
                    <Tags page={page} />
                </Stack>
                <Flex gap={2} wrap="wrap"><Actions page={page} text /></Flex>
                <Grid gridTemplateColumns={[1, 1, 2]} gap={[5, 5, 4]}>
                    <LinkList title="La linkano nel testo" none="Nessuna pagina: ci si arriva dal menu, da Google o da un link diretto.">{list(page.linkedFrom, ArrowLeftIcon)}</LinkList>
                    <LinkList title="Linka nel testo" none="Nessuna pagina del sito.">{list(page.linksTo, ArrowRightIcon)}</LinkList>
                </Grid>
            </Stack>
        </Dialog>
    )
}

function LinkList({ title, none, children }: { title: string; none: string; children: ReactNode[] }) {
    return (
        <Stack gap={2}>
            <Text role="heading" aria-level={3} size={1} weight="semibold">{title}{children.length > 0 && ` · ${children.length}`}</Text>
            {children.length ? <Stack gap={1}>{children}</Stack> : <Text muted size={1}>{none}</Text>}
        </Stack>
    )
}
