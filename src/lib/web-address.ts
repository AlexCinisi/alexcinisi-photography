// Gmail e altri programmi trasformano "sito.com" in un link anche nel testo semplice,
// dove escapeHtml non può nulla. Chi scrive un indirizzo web al posto del nome non
// deve vederlo partire in un'email del dominio: il saluto resta senza nome.
// "J.Robert" ci casca: riceve un saluto neutro, e la richiesta passa comunque.
const WEB_ADDRESS = /http|www\.|[\p{L}\p{N}-]\.\p{L}{2,}/iu;

export function containsWebAddress(value: string): boolean {
  return WEB_ADDRESS.test(value);
}
