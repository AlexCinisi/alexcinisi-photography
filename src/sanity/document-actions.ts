import type { DocumentActionComponent } from 'sanity'

type State = 'published' | 'unpublished'

// Sanity riconosce un'azione dalla sua funzione: una nuova a ogni richiesta ripartirebbe da zero,
// con la finestra di conferma che si chiude da sola. Per questo se ne crea una sola.
const wrapped: Record<State, WeakMap<DocumentActionComponent, DocumentActionComponent>> = {
    published: new WeakMap(),
    unpublished: new WeakMap(),
}

/** Un'azione di Sanity che compare solo se il documento è pubblicato, o solo se non lo è. */
export function onlyWhen(state: State, original: DocumentActionComponent): DocumentActionComponent {
    const existing = wrapped[state].get(original)
    if (existing) return existing

    const Action: DocumentActionComponent = (props) => {
        const result = original(props) // sempre chiamata: dentro usa gli hook di React
        // Finché il documento si carica `published` è vuoto anche se è online
        const visible = state === 'published' ? !!props.published : props.ready && !props.published
        return visible ? result : null
    }
    Action.displayName = original.displayName
    // Con il nome «discardChanges» Sanity offre «Discard version» anche col tasto destro su «Draft»,
    // senza passare da qui: cancellerebbe l'unica copia. Senza nome resta solo la voce in basso.
    if (original.action !== 'discardChanges') Action.action = original.action
    wrapped[state].set(original, Action)
    return Action
}
