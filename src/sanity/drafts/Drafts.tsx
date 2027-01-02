import { useCallback, useEffect, useState } from 'react'
import { CheckmarkCircleIcon } from '@sanity/icons/CheckmarkCircle'
import { EditIcon } from '@sanity/icons/Edit'
import { PublishIcon } from '@sanity/icons/Publish'
import { RefreshIcon } from '@sanity/icons/Refresh'
import { Badge, Box, Button, Card, Checkbox, Container, Flex, Heading, Spinner, Stack, Text } from '@sanity/ui'
import { getPublishedId, useClient, useWorkspace, validateDocument, type Path, type SanityDocument, type SchemaType } from 'sanity'
import { IntentLink } from 'sanity/router'
import { styled } from 'styled-components'
import { draftsQuery } from '@/lib/sanity/queries'
import { SINGLETON_TYPES } from '../page-paths'
import { GROUPS, typeSection, typeTitle } from '../structure'
import { draftErrors, publishDrafts, type CheckedDraft, type Outcome } from './publish-drafts'

interface Draft extends CheckedDraft {
    type: string
    updatedAt: string
    ads: boolean
    /** Con anche un solo errore la bozza non si pubblica. */
    errors: string[]
    warnings: number
}

const ADS_TYPES = GROUPS.find(({ id }) => id === 'ads')!.types.map(([type]) => type)
// Le bozze scritte insieme hanno la stessa revisione: serve anche l'id. Una bozza cambiata
// ha una chiave nuova, quindi torna da sola senza spunta
const keyOf = (draft: CheckedDraft) => `${draft.id} ${draft.rev}`

/** Il punto della pagina, con i nomi che si leggono nell'editor: «Galleria, n. 3, Alt Text». */
function fieldName(type: SchemaType | undefined, path: Path, doc: SanityDocument) {
    let schema = type
    let value: unknown = doc
    const names: string[] = []
    for (const step of path) {
        if (typeof step === 'string') {
            const field = schema && 'fields' in schema ? schema.fields.find(({ name }) => name === step)?.type : undefined
            names.push(field?.title ?? step)
            schema = field
            value = (value as Record<string, unknown> | undefined)?.[step]
            continue
        }
        const items: { _key?: string; _type?: string }[] = Array.isArray(value) ? value : []
        const index = typeof step === 'number' ? step : items.findIndex((item) => '_key' in step && item?._key === step._key)
        const item = items[index]
        names.push(`n. ${index + 1}`)
        const types = schema && 'of' in schema ? schema.of : []
        schema = types.find(({ name }) => name === item?._type) ?? types[0]
        value = item
    }
    return names.join(', ')
}

function useDrafts() {
    const client = useClient({ apiVersion: '2025-02-19' })
    const workspace = useWorkspace()
    const [drafts, setDrafts] = useState<Draft[] | null>(null)
    const [outcomes, setOutcomes] = useState<Outcome[]>([])
    const [busy, setBusy] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)

    const read = useCallback(async () => {
        setError(null)
        setBusy('Leggo e controllo le bozze…')
        try {
            const found = await client.fetch(draftsQuery, { singletonTypes: SINGLETON_TYPES }, { perspective: 'raw' })
            const checked = await Promise.all(found.map(async ({ doc, name, publishedRev, isDouble }): Promise<Draft> => {
                const document = doc as SanityDocument
                const markers = await validateDocument({ document, workspace })
                const type = workspace.schema.get(doc._type)
                return {
                    id: doc._id,
                    rev: doc._rev,
                    publishedRev: publishedRev ?? undefined,
                    name: name || typeTitle(doc._type) || doc._type,
                    type: doc._type,
                    updatedAt: doc._updatedAt,
                    ads: ADS_TYPES.includes(doc._type),
                    errors: draftErrors(type, markers, (path) => fieldName(type, path, document), isDouble),
                    warnings: markers.filter(({ level }) => level === 'warning').length,
                }
            }))
            // Le landing delle ads in fondo, lontane dalle pagine del sito
            setDrafts([...checked.filter(({ ads }) => !ads), ...checked.filter(({ ads }) => ads)])
        } catch (reason) {
            // Un elenco vecchio non si pubblica
            setDrafts(null)
            setError(reason instanceof Error ? reason.message : String(reason))
        }
        setBusy(null)
    }, [client, workspace])

    const publish = async (chosen: Draft[]) => {
        setBusy('Pubblico…')
        setOutcomes(await publishDrafts(client, chosen))
        await read()
    }

    useEffect(() => void read(), [read])
    return { drafts, outcomes, busy, error, read, publish }
}

// Titoli con `role`, e non con h1 e h2: lo Studio carica anche il CSS del sito, che li colora
export function Drafts() {
    const { drafts, outcomes, busy, error, read, publish } = useDrafts()
    const [selected, setSelected] = useState<string[]>([])
    const chosen = drafts?.filter((draft) => !draft.errors.length && selected.includes(keyOf(draft))) ?? []
    const toggle = (key: string) => setSelected((keys) => (keys.includes(key) ? keys.filter((other) => other !== key) : [...keys, key]))

    return (
        <Card height="fill" overflow="auto" tone="transparent">
            <Container width={2} paddingX={[3, 3, 4]} paddingY={[4, 4, 5]}>
                <Stack gap={[4, 4, 5]}>
                    <Flex align="center" gap={3}>
                        <Stack flex={1} gap={3}>
                            <Heading role="heading" aria-level={1} size={[1, 1, 2]}>Bozze da pubblicare</Heading>
                            <Text muted size={1}>{busy ?? 'Spunta quelle da mettere online, poi premi il pulsante in fondo.'}</Text>
                        </Stack>
                        {busy && <Spinner muted />}
                        <Button icon={RefreshIcon} mode="ghost" text="Rileggi" disabled={!!busy} onClick={() => void read()} />
                    </Flex>

                    {error && (
                        <Card border padding={4} radius={3} tone="critical" role="alert">
                            <Text size={1}>Non riesco a leggere le bozze: {error}. Premi «Rileggi».</Text>
                        </Card>
                    )}

                    {outcomes.length > 0 && <Outcomes outcomes={outcomes} />}

                    {drafts?.length === 0 && (
                        <Card border padding={4} radius={3}>
                            <Flex align="center" gap={3}>
                                <Text size={2}><CheckmarkCircleIcon /></Text>
                                <Text size={1}>Nessuna bozza aperta: tutto quello che hai scritto è pubblicato.</Text>
                            </Flex>
                        </Card>
                    )}

                    {!!drafts?.length && (
                        <>
                            <Stack gap={2}>
                                {drafts.map((draft) => (
                                    <DraftRow key={draft.id} draft={draft} checked={chosen.includes(draft)} disabled={!!busy} toggle={() => toggle(keyOf(draft))} />
                                ))}
                            </Stack>
                            <Flex justify="flex-end">
                                <Button
                                    icon={PublishIcon}
                                    tone="positive"
                                    padding={4}
                                    text={chosen.length ? `Pubblica le selezionate (${chosen.length})` : 'Pubblica le selezionate'}
                                    disabled={!!busy || !chosen.length}
                                    onClick={() => {
                                        void publish(chosen)
                                        // Anche quella rifiutata torna senza spunta: si riguarda e si sceglie di nuovo
                                        setSelected([])
                                    }}
                                />
                            </Flex>
                        </>
                    )}
                </Stack>
            </Container>
        </Card>
    )
}

function Outcomes({ outcomes }: { outcomes: Outcome[] }) {
    const done = outcomes.filter(({ problem }) => !problem)
    const failed = outcomes.filter(({ problem }) => problem)
    return (
        <Stack gap={2} role="status">
            {done.length > 0 && (
                <Card border padding={4} radius={3} tone="positive">
                    <Text size={1}>Pubblicate: {done.map(({ draft }) => draft.name).join(', ')}. Sul sito si vedono di solito in pochi secondi; se l&apos;avviso di Sanity non arriva, entro un&apos;ora.</Text>
                </Card>
            )}
            {failed.map(({ draft, problem }) => (
                <Card key={draft.id} border padding={4} radius={3} tone="critical">
                    <Text size={1}>{draft.name} non è stata pubblicata: {problem}</Text>
                </Card>
            ))}
        </Stack>
    )
}

// Una <label>, così si spunta toccando tutta la riga. Il CSS del sito le vuole piccole e maiuscole
const Row = styled.label`
    display: flex;
    flex: 1;
    gap: 12px;
    padding: 20px;
    letter-spacing: normal;
    text-transform: none;
`

function DraftRow({ draft, checked, disabled, toggle }: { draft: Draft; checked: boolean; disabled: boolean; toggle: () => void }) {
    const { id, type, name, ads, errors, warnings, publishedRev } = draft
    const blocked = errors.length > 0
    const section = typeSection(type)
    const date = new Date(draft.updatedAt).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })
    return (
        <Card border radius={3} tone={blocked ? 'critical' : ads ? 'caution' : 'default'}>
            <Flex align="flex-start">
                <Row>
                    <Checkbox checked={checked} disabled={disabled || blocked} onChange={toggle} />
                    <Stack flex={1} gap={3}>
                        <Text size={1} weight="semibold">{name}</Text>
                        <Text muted size={1}>{section === name ? '' : `${section}, `}modificata il {date}</Text>
                        {(ads || !publishedRev || blocked || warnings > 0) && (
                            <Flex gap={1} wrap="wrap">
                                {ads && <Badge tone="caution">Landing ADS</Badge>}
                                {!publishedRev && <Badge tone="primary">Mai pubblicata</Badge>}
                                {blocked && <Badge tone="critical">Non si può pubblicare</Badge>}
                                {warnings > 0 && <Badge>{warnings === 1 ? '1 avviso' : `${warnings} avvisi`}, non blocca</Badge>}
                            </Flex>
                        )}
                        {errors.map((message, index) => <Text key={index} size={1}>{message}</Text>)}
                    </Stack>
                </Row>
                <Box padding={2}>
                    <Button as={IntentLink} intent="edit" params={{ id: getPublishedId(id), type }} icon={EditIcon} mode="bleed" padding={3} title="Apri la bozza" aria-label={`Apri la bozza ${name}`} />
                </Box>
            </Flex>
        </Card>
    )
}
