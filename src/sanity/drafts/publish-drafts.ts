import type { SanityClient } from 'sanity'

/** Una bozza com'era quando è stata letta e controllata. */
export interface CheckedDraft {
    id: string
    rev: string
    /** Manca se il documento non è mai stato pubblicato. */
    publishedRev?: string
    name: string
}

export interface Outcome {
    draft: CheckedDraft
    /** Perché non è stata pubblicata. Manca se è andata bene. */
    problem?: string
}

const isConflict = (reason: unknown) => (reason as { statusCode?: number } | null)?.statusCode === 409

/**
 * Pubblica le bozze una alla volta: se una non passa, le altre vanno avanti.
 * Va online solo la versione controllata: se nel frattempo qualcuno l'ha cambiata, Sanity rifiuta.
 */
export async function publishDrafts(client: Pick<SanityClient, 'action'>, drafts: CheckedDraft[]): Promise<Outcome[]> {
    const outcomes: Outcome[] = []
    for (const draft of drafts) {
        try {
            await client.action({
                actionType: 'sanity.action.document.publish',
                draftId: draft.id,
                publishedId: draft.id.replace(/^drafts\./, ''),
                ifDraftRevisionId: draft.rev,
                ...(draft.publishedRev && { ifPublishedRevisionId: draft.publishedRev }),
            })
            outcomes.push({ draft })
        } catch (reason) {
            const problem = isConflict(reason) ? 'è cambiata dopo il controllo: riguardala e riprova' : reason instanceof Error ? reason.message : String(reason)
            outcomes.push({ draft, problem })
        }
    }
    return outcomes
}
