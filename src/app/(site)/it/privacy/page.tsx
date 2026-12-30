import type { Metadata } from 'next'
import Link from 'next/link'
import LegalTable from '@/components/LegalTable'
import { ANALYTICS_NOTICE_LIVE, CONSENT_DAYS } from '@/lib/consent'
import { GARANTE_EMAIL, GARANTE_PEC, LEGAL_EMAIL, LEGAL_PEC, PRIVACY_URL, PRIVACY_VERSION, privacyUpdated } from '@/lib/legal'

// Stesso testo di /privacy: ogni modifica va fatta nelle due lingue.
export const metadata: Metadata = {
  title: 'Informativa sulla privacy',
  description: 'Informativa sulla privacy di Alex Cinisi Photography: quali dati raccogliamo, i cookie e i vostri diritti secondo il GDPR.',
  robots: 'noindex, follow',
  alternates: {
    canonical: PRIVACY_URL.it,
    languages: { en: PRIVACY_URL.en, it: PRIVACY_URL.it, 'x-default': PRIVACY_URL.en },
  },
}

export default function InformativaPrivacyPage() {
  return (
    <main lang="it">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <span>Informativa sulla privacy</span>
      </div>

      <section className="legal-page">
        <div className="legal-max">
          <h1 className="legal-title">Informativa sulla privacy</h1>
          <p className="legal-meta">Ultimo aggiornamento: {privacyUpdated('it-IT')} &middot; Versione:&nbsp;{PRIVACY_VERSION} &middot; <Link href="/privacy" hrefLang="en" lang="en">English</Link></p>

          <div className="legal-body">

            <h2>1. Titolare del trattamento</h2>
            <p>
              Alex Cinisi Photography<br />
              Via Enrico Fermi, 45<br />
              90010 Ficarazzi (PA), Italia<br />
              P.IVA: IT06799650822<br />
              Email: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><br />
              PEC: {LEGAL_PEC}<br />
              Sito: alexcinisiphotography.com
            </p>
            <p>(Di seguito &quot;noi&quot; o &quot;il Titolare&quot;.)</p>
            <p>Non abbiamo nominato un Responsabile della protezione dei dati (DPO): per la nostra attività la legge non lo richiede.</p>

            <h2>2. A cosa si applica questa informativa</h2>
            <p>Questa informativa spiega come raccogliamo, usiamo, conserviamo e proteggiamo i vostri dati personali quando:</p>
            <ul>
              <li>visitate il nostro sito;</li>
              <li>ci scrivete una richiesta: dal modulo di contatto, per email, su Instagram o WhatsApp, o tramite una piattaforma di prenotazione;</li>
              <li>usate il nostro portale clienti per vedere una proposta, firmare un contratto, compilare un questionario o seguire il vostro piano pagamenti;</li>
              <li>prenotate i nostri servizi e ricevete le vostre foto e i vostri video.</li>
            </ul>
            <p>È resa ai sensi degli articoli 13 e 14 del Regolamento UE 2016/679 (&quot;GDPR&quot;) e del D.Lgs. 196/2003, come modificato dal D.Lgs. 101/2018.</p>

            <h2>3. Dati che raccogliamo</h2>

            <h3>3a. Quando ci scrivete una richiesta</h3>
            <ul>
              <li>Il vostro nome e quello del partner</li>
              <li>Indirizzo email, e numero di telefono e profilo Instagram se ce li date</li>
              <li>Data, luogo e tipo di evento, numero di invitati e il vostro wedding planner, se c&apos;è</li>
              <li>Il vostro budget, se ce lo dite</li>
              <li>Il vostro messaggio e il servizio che vi interessa</li>
              <li>Come ci avete trovato, se ce lo dite</li>
              <li>Dal modulo di contatto: la pagina da cui scrivete e quella da cui arrivate, quanto siete rimasti sulla pagina, la lingua, il browser e il tipo di dispositivo, e la vostra posizione approssimativa (città, regione e paese, ricavati dall&apos;indirizzo IP)</li>
              <li>Se chiedete la nostra guida per sposarsi in Sicilia: nome, indirizzo email e, se lo indicate, l&apos;anno del matrimonio, che usiamo per mandarvela e per rispondervi se ci scrivete</li>
            </ul>

            <h3>3b. Quando usate il portale clienti</h3>
            <p>Stiamo passando da un portale clienti esterno al nostro. I punti qui sotto descrivono il nostro portale, su clients.alexcinisiphotography.com. Se il vostro link apre il portale esterno, i dati sono trattati lì dal fornitore indicato nella sezione 6.</p>
            <ul>
              <li>La proposta che prepariamo per voi, le opzioni che scegliete e, se rinunciate, il motivo (facoltativo)</li>
              <li>Data e ora della prima e dell&apos;ultima apertura delle pagine della proposta e del contratto, per sapere se le avete viste. Non registriamo l&apos;apertura delle nostre email e non usiamo pixel di tracciamento: il clic su un link in una email conta solo come apertura della pagina del portale.</li>
              <li>Il vostro indirizzo IP serve per poco, in memoria, a proteggere il portale dagli abusi (limitando i tentativi ripetuti) e non viene salvato, salvo nel registro della firma qui sotto, che comincia quando scrivete i vostri dati per il contratto.</li>
              <li>Mentre leggete e firmate un contratto, il vostro browser ricorda fin dove avete letto e pochi dettagli tecnici, solo finché non chiudete la scheda.</li>
            </ul>

            <h3>3c. Quando prenotate</h3>
            <ul>
              <li>Nomi legali, indirizzo, codice fiscale, email e telefono di chi firma il contratto, il profilo Instagram se ce lo date, l&apos;intestatario della fattura, e i dati dell&apos;azienda se prenota un&apos;azienda</li>
              <li>Il registro della firma: il testo firmato, il nome che avete scritto, le scelte che avete fatto (compresa quella sulla pubblicazione delle foto), data e ora e indirizzo IP. Nel nostro portale registriamo anche che avete letto il contratto fino in fondo, il browser e l&apos;impronta digitale del documento. Lo teniamo per provare la firma.</li>
              <li>Il piano pagamenti, i pagamenti fatti e gli eventuali rimborsi. Non vediamo né conserviamo i dati della vostra carta: i pagamenti passano dai fornitori elencati sotto.</li>
              <li>Dal questionario: programma della giornata, luoghi e indirizzi, tipo di cerimonia, wedding planner, lista delle foto, nomi e ruoli dei familiari e degli invitati da fotografare, e le situazioni familiari delicate che volete farci sapere. Per le sessioni di coppia e le proposte di matrimonio, anche come vi siete conosciuti, come sarete vestiti e che cosa vi mette a disagio davanti all&apos;obiettivo; per una proposta, il nome della persona a cui la fate e di chi vi aiuta. Per battesimi, comunioni e compleanni, nome ed età di chi si festeggia e nomi dei genitori.</li>
              <li>Le foto e i video che realizziamo al vostro evento</li>
            </ul>

            <h3>3d. Dati raccolti automaticamente sul sito</h3>
            <p>Quando navigate sul sito, questi dati possono essere raccolti con cookie e tecnologie simili (solo dopo il vostro consenso{ANALYTICS_NOTICE_LIVE && ", tranne Google Analytics per chi visita il sito dall'Australia, come spiega la sezione 4"}):</p>
            <ul>
              <li>Indirizzo IP (anonimizzato da Google Analytics 4)</li>
              <li>Tipo e versione del browser</li>
              <li>Tipo di dispositivo e sistema operativo</li>
              <li>Pagine visitate, tempo sulla pagina e percorso di navigazione</li>
              <li>URL di provenienza</li>
              <li>Posizione geografica approssimativa (a livello di città, ricavata dall&apos;IP)</li>
              <li>Clic, scorrimento e interazioni (con le registrazioni delle sessioni di Microsoft Clarity)</li>
              <li>Dati pubblicitari: clic sui nostri annunci Meta, navigazione sul sito dopo un clic su un annuncio ed eventi come l&apos;invio di un modulo o un contatto (con il Meta Pixel, solo con il consenso ai cookie di marketing)</li>
              <li>Età, genere e interessi stimati, in forma aggregata, se avete effettuato l&apos;accesso a Google e nel vostro account è attiva la personalizzazione degli annunci (con Google signals)</li>
            </ul>
            <p>Vercel, che ospita il sito, conta anche le visite e misura la velocità delle pagine per noi, per tutti i visitatori e senza cookie pubblicitari o di tracciamento. Registra la pagina aperta, quella di provenienza, browser, dispositivo e sistema operativo, velocità della connessione e posizione approssimativa. Le visite si distinguono con un codice che dura al massimo 24 ore, e non sono collegate al vostro nome o indirizzo IP.</p>
            <p>Il nostro portale clienti non usa cookie di statistica, di pubblicità né di tracciamento.</p>

            <h3>3e. Categorie particolari di dati</h3>
            <p>Il tipo di cerimonia e i suoi luoghi (per esempio un matrimonio in chiesa, un battesimo o una comunione) possono rivelare convinzioni religiose, che il GDPR protegge come categoria particolare di dati (art. 9). Li chiediamo nel questionario solo per preparare e fotografare la vostra giornata: li usiamo solo per questo e li comunichiamo solo ai collaboratori che lavorano all&apos;evento, oltre ai fornitori dei nostri sistemi (sezione 6). Il tipo di cerimonia indicato nel questionario lo cancelliamo al primo controllo mensile dopo 30 giorni dall&apos;evento; se ci prenotate per un battesimo o una comunione, il servizio è scritto nel contratto, che teniamo 10 anni (sezione 8); il luogo della cerimonia fa parte del programma della giornata, e lo teniamo quanto il resto del programma (sezione 8).</p>
            <p>Non chiediamo dati sulla salute. Vi preghiamo di non scriverli nei messaggi né nel questionario; se lo fate, li usiamo solo per organizzare la giornata e li cancelliamo insieme ai dati del questionario (sezione 8).</p>
            <p>Le nostre gallerie online non usano il riconoscimento dei volti: non trattiamo dati biometrici.</p>

            <h2>4. Finalità e basi giuridiche</h2>
            <LegalTable
              head={["Finalità", "Dati", "Base giuridica (GDPR)"]}
              rows={[
                ["Rispondere alla richiesta e preparare una proposta", "Dati della richiesta (3a)", "Art. 6, par. 1, lett. b: misure precontrattuali su vostra richiesta"],
                ["Capire come ci trovano le coppie", "La risposta a \"Come ci avete trovato?\", se ce la date", "Art. 6, par. 1, lett. f: legittimo interesse a sapere da quali canali arrivano le richieste"],
                ["Capire il contesto della richiesta, per esempio l'ora giusta per rispondere, e quali pagine portano richieste", "Pagina da cui scrivete, pagina di provenienza, tempo sulla pagina, browser, dispositivo, lingua, posizione approssimativa", "Art. 6, par. 1, lett. f: legittimo interesse a rispondere in modo utile e a migliorare il sito"],
                ["Mostrare la proposta nel portale clienti e registrare le aperture delle pagine", "Dati del portale (3b)", "Art. 6, par. 1, lett. b: misure precontrattuali"],
                ["Mandarvi la nostra guida, se la chiedete", "Nome, indirizzo email, anno del matrimonio se lo indicate", "Art. 6, par. 1, lett. b: su vostra richiesta"],
                ["Proteggere il portale dagli abusi", "Indirizzo IP, solo in memoria", "Art. 6, par. 1, lett. f: legittimo interesse alla sicurezza"],
                ["Proteggere i moduli del sito da bot e abusi", "Indirizzo IP, dati tecnici del browser", "Art. 6, par. 1, lett. f: legittimo interesse alla sicurezza"],
                ["Contratto, firma e pagamenti", "Dati della prenotazione (3c)", "Art. 6, par. 1, lett. b: esecuzione del contratto"],
                ["Provare la firma del contratto", "Registro della firma", "Art. 6, par. 1, lett. f: legittimo interesse a provare l'accordo"],
                ["Organizzare la giornata: programma, luoghi, lista delle foto", "Questionario", "Art. 6, par. 1, lett. b: esecuzione del contratto"],
                ["Familiari, invitati, la persona a cui fate la proposta e chi vi aiuta: lista delle foto, nomi dei genitori, situazioni familiari delicate", "Nomi, ruoli e ciò che ci dite", "Art. 6, par. 1, lett. f: legittimo interesse a fotografare le persone che ci indicate e a rispettare la vostra famiglia quel giorno"],
                ["Tipo di cerimonia e luoghi religiosi", "Questionario", "Art. 6, par. 1, lett. b: il contratto"],
                ["Pubblicare le foto nel portfolio, sul sito, sul blog e sui social, nel materiale promozionale, su riviste e in concorsi", "Foto e video in cui comparite", "Art. 6, par. 1, lett. a: il consenso dato nel contratto (e art. 96 della legge sul diritto d'autore)"],
                ["Mostrare sul sito le recensioni che avete pubblicato su una piattaforma di recensioni", "Il nome e la recensione, come li avete pubblicati", "Art. 6, par. 1, lett. f: legittimo interesse a mostrare recensioni pubbliche; potete chiederci di togliere la vostra in qualsiasi momento"],
                ["Email occasionali su servizi simili a quelli acquistati", "Il vostro indirizzo email", "Art. 130, comma 4, del Codice privacy; potete opporvi in qualsiasi momento"],
                ["Novità e offerte occasionali per email", "Il vostro indirizzo email", "Art. 6, par. 1, lett. a: il vostro consenso, con una casella facoltativa alla firma; potete revocarlo in qualsiasi momento"],
                ["Fatturazione e contabilità", "Dati di fatturazione", "Art. 6, par. 1, lett. c: obbligo di legge"],
                ["Copie di sicurezza e protezione dei nostri sistemi", "Tutti i dati che teniamo, cifrati", "Art. 6, par. 1, lett. f: legittimo interesse alla sicurezza (art. 32 GDPR)"],
                ["Statistiche del sito (traffico e comportamento)", "Dati di navigazione, cookie", "Art. 6, par. 1, lett. a: vostro consenso esplicito"],
                ...(ANALYTICS_NOTICE_LIVE ? [["Statistiche del sito per chi lo visita dall'Australia (Google Analytics, senza funzioni pubblicitarie)", "Pagine viste, dispositivo, posizione approssimativa", "Art. 6, par. 1, lett. f: legittimo interesse a capire come il sito è usato. Potete opporvi in qualsiasi momento, dal banner o da \"Cookie Preferences\""]] : []),
                ["Contare le visite e misurare la velocità delle pagine", "I dati indicati in 3d per Vercel", "Art. 6, par. 1, lett. f: legittimo interesse a sapere come il sito è usato e funziona"],
                ["Conservare la prova del vostro consenso ai cookie, e contare i rifiuti", "Un numero casuale, data e ora, categorie accettate, versione della Cookie Policy, paese e, se cambiate idea, quando. Nessun indirizzo IP e nessun dato del browser. Per i rifiuti, solo un conteggio giornaliero", "Art. 6, par. 1, lett. c: obbligo di legge di dimostrare il consenso (art. 7, par. 1, GDPR)"],
                ["Registrazioni delle sessioni e mappe di calore (migliorare il sito)", "Interazioni, pagine viste", "Art. 6, par. 1, lett. a: vostro consenso esplicito"],
                ["Funzionamento del sito (cookie tecnici)", "Cookie tecnici", "Art. 6, par. 1, lett. f: legittimo interesse"],
                ["Misurare l'efficacia della pubblicità sulle piattaforme Meta (Facebook, Instagram)", "Navigazione, clic sugli annunci, invii dei moduli; quando mandate un modulo, anche email, telefono e nome trasformati in un'impronta (hash SHA-256), indirizzo IP e browser, mandati a Meta dal nostro server", "Art. 6, par. 1, lett. a: vostro consenso esplicito"],
                ["Misurare la nostra pubblicità su Google e mostrarla a chi ha visitato questo sito, quando facciamo annunci su Google", "Navigazione, identificativi pubblicitari", "Art. 6, par. 1, lett. a: vostro consenso esplicito"],
                ["Creare pubblici di remarketing per le campagne Meta", "Navigazione, identificativi pubblicitari", "Art. 6, par. 1, lett. a: vostro consenso esplicito"],
                ["Adempiere agli obblighi di legge", "I dati necessari", "Art. 6, par. 1, lett. c: obbligo di legge"],
                ["Accertare, esercitare o difendere un diritto in una controversia", "Il contratto e i dati che riguardano la controversia", "Art. 6, par. 1, lett. f: legittimo interesse a difendere i nostri diritti"],
              ]}
            />
            <p>Darci i dati per una richiesta o una prenotazione è facoltativo, ma senza di essi non possiamo rispondervi né fornire il servizio.</p>
            <p>Potete revocare il consenso in qualsiasi momento: per i cookie dal link &quot;Cookie Preferences&quot; in fondo al sito, per il resto scrivendoci. La revoca non tocca la liceità di quanto fatto prima.</p>

            <h2>5. Come usiamo i dati</h2>
            <p>Usiamo i dati per:</p>
            <ul>
              <li>rispondere alla vostra richiesta e preparare una proposta su misura;</li>
              <li>preparare contratto e piano pagamenti, e organizzare la giornata;</li>
              <li>fotografare e filmare il vostro evento, e consegnarvi galleria e prodotti;</li>
              <li>comunicare con voi su disponibilità, organizzazione e logistica;</li>
              <li>analizzare il traffico del sito per migliorare sito e servizi;</li>
              <li>adempiere agli obblighi di legge e fiscali.</li>
            </ul>
            <p>Usiamo strumenti di scrittura assistita dall&apos;intelligenza artificiale per le bozze di alcuni messaggi, sia a chi ci scrive una richiesta sia a chi ha già prenotato, e per ordinare le nostre note di lavoro. Quando la prima risposta a una richiesta è scritta in automatico, lo strumento non riceve l&apos;indirizzo email e il telefono che scrivete nel modulo; un filtro automatico toglie anche gli indirizzi email e la maggior parte dei numeri di telefono dal testo del messaggio, ma qualcuno può sfuggirgli. Negli altri casi il testo di un messaggio che ci avete mandato può arrivare allo strumento come lo avete scritto. I messaggi preparati così li legge e li manda sempre una persona.</p>
            <p>Non prendiamo decisioni automatizzate né facciamo profilazione che produca effetti giuridici su di voi.</p>

            <h3>Pubblicazione delle vostre foto</h3>
            <p>Con il consenso dato nel contratto possiamo pubblicare una selezione di foto e video della vostra giornata nel portfolio, sul sito, sul blog, sui social e nel materiale promozionale, e mandarla a riviste e concorsi. Potete rifiutarlo senza costi in più, alla firma o scrivendoci prima di firmare, e revocarlo in qualsiasi momento dopo: smettiamo di pubblicare contenuti nuovi e togliamo i post esistenti dal nostro sito e dai nostri canali entro 30 giorni. I contenuti già condivisi da altri, o il materiale già stampato o mandato a riviste e concorsi, possono sfuggire al nostro controllo. Evitiamo le immagini in cui i minori sono chiaramente riconoscibili, salvo l&apos;autorizzazione dei genitori o dei tutori. Battesimi, comunioni e compleanni si pubblicano solo con l&apos;autorizzazione esplicita di chi firma. Senza una revoca, i post pubblicati restano online senza limite di tempo.</p>

            <h2>6. Destinatari e responsabili del trattamento</h2>
            <p>I vostri dati vanno solo ai destinatari qui sotto, e a ciascuno solo quelli che gli servono. I fornitori tecnologici trattano i dati per nostro conto come responsabili del trattamento, secondo le loro condizioni sul trattamento dei dati; quelli segnati &quot;titolare autonomo&quot; decidono come usarli secondo la propria informativa. Il laboratorio di stampa, il laboratorio fotografico e i collaboratori del nostro team ricevono i dati solo per fare il lavoro che chiediamo loro.</p>
            <LegalTable
              head={["Destinatario", "Ruolo", "Sede", "Garanzia"]}
              rows={[
                ["Google (Google Workspace: email e calendario)", "La nostra posta di lavoro, dove il laboratorio fotografico ci manda anche le scansioni dei vostri rullini; il calendario con i vostri nomi, la data che ci avete chiesto, e orario, luogo, programma e lista delle foto della vostra giornata", "Stati Uniti", "EU-US Data Privacy Framework"],
                ["Resend", "Consegna dei messaggi del modulo di contatto alla nostra casella, della conferma automatica a voi e della nostra guida, se la chiedete", "Stati Uniti", "EU-US Data Privacy Framework; Clausole contrattuali standard"],
                ["Cloudflare", "Dominio, sicurezza, il controllo che protegge i moduli del sito dai bot (Turnstile) e il collegamento protetto al nostro portale clienti, che gira su un nostro server in Italia", "Stati Uniti", "EU-US Data Privacy Framework; Clausole contrattuali standard"],
                ["Anthropic Ireland, Limited", "Bozze dei nostri messaggi e note di lavoro scritte con l'IA, come dice la sezione 5. Titolare autonomo per il proprio servizio.", "Irlanda (UE); dati trasferiti negli Stati Uniti", "Clausole contrattuali standard"],
                ["Stripe", "Pagamenti con carta e online. Titolare autonomo per la prevenzione delle frodi.", "Irlanda (UE) e Stati Uniti", "EU-US Data Privacy Framework"],
                ["PayPal", "Pagamenti, se scegliete PayPal. Titolare autonomo.", "Lussemburgo (UE)", "—"],
                ["SumUp", "Pagamenti con carta di persona. Titolare autonomo.", "Unione europea", "—"],
                ["Aruba PEC", "Fatturazione elettronica e conservazione a norma", "Italia", "—"],
                ["Aruba (Aruba Drive)", "Archivio online dei file delle vostre foto e dei vostri video. Non si usa con l'opzione PRIVATE/NDA.", "Italia", "—"],
                ["Il nostro laboratorio di stampa", "Le foto per gli album e le stampe che ordinate", "Italia", "—"],
                ["Il nostro laboratorio fotografico", "I rullini della vostra giornata o sessione, se ci sono, per svilupparli e scansionarli, anche con l'opzione PRIVATE/NDA", "Italia", "—"],
                ["La nostra banca", "I pagamenti con bonifico. Titolare autonomo.", "Italia", "—"],
                ["Pic-Time", "Gallerie online per la consegna di foto e video", "Israele", "Decisione di adeguatezza della Commissione europea"],
                ["Tailscale", "Rete privata con cui raggiungiamo i nostri sistemi dai nostri dispositivi", "Stati Uniti o Canada", "Clausole contrattuali standard"],
                ["GitHub", "Archivio privato delle nostre note di lavoro (nomi, date e luoghi; mai contatti né importi). Titolare autonomo.", "Stati Uniti", "EU-US Data Privacy Framework; Clausole contrattuali standard"],
                ["Apple (iCloud)", "Copie cifrate dei nostri backup, che Apple non può leggere; notifiche sul telefono senza nomi", "Irlanda (UE)", "—"],
                ["Meta Platforms Ireland Ltd.", "Messaggi che ci mandate su Instagram e WhatsApp; le nostre pagine social; misurazione della pubblicità, pubblici di remarketing e ottimizzazione degli annunci (Meta Pixel). Titolare autonomo per le sue piattaforme.", "Irlanda (UE); i dati possono essere trasferiti negli Stati Uniti", "EU-US Data Privacy Framework"],
                ["Lens & Vows", "Se avete prenotato su Lens & Vows: la piattaforma dove avete prenotato e pagato. Titolare autonomo.", "Portogallo (UE)", "—"],
                ["Matrimonio.com", "Se ci avete scritto da Matrimonio.com: la piattaforma da cui avete mandato la richiesta. Titolare autonomo.", "Spagna (UE)", "—"],
                ["Google (Google Analytics 4, Google Tag Manager)", "Statistiche del sito, gestione dei tag e, con il vostro consenso, misurazione della pubblicità e pubblici", "Stati Uniti", "EU-US Data Privacy Framework"],
                ["Microsoft Corporation (Clarity)", "Mappe di calore e registrazioni delle sessioni", "Stati Uniti", "EU-US Data Privacy Framework"],
                ["Vercel Inc.", "Hosting del sito, conteggio delle visite e velocità delle pagine", "Stati Uniti", "EU-US Data Privacy Framework"],
                ["Upstash", "Database per il registro dei consensi ai cookie e per contare per poco tempo gli invii dei moduli per indirizzo IP, per fermare gli abusi", "Irlanda (UE); la società ha sede negli Stati Uniti", "EU-US Data Privacy Framework; Clausole contrattuali standard"],
                ["Canva", "Impaginazione dei nostri post, con le foto che avete accettato di pubblicare", "Australia", "Clausole contrattuali standard"],
                ["Sanity", "Gestione dei contenuti del sito e invio delle immagini che vedete sul sito, per cui riceve il vostro indirizzo IP", "Norvegia (SEE) e Stati Uniti", "Paese del SEE; Clausole contrattuali standard"],
                ["Cal.com", "Prenotazione di una chiamata con noi, se la prenotate", "Stati Uniti", "EU-US Data Privacy Framework; Clausole contrattuali standard"],
                ["Fornitore del portale clienti esterno (finché la vostra prenotazione non passa al nostro portale)", "Preventivi, contratti, questionari e piani di pagamento", "Australia", "Nessuna decisione di adeguatezza: trasferimento necessario all'esecuzione del vostro contratto (art. 49, par. 1, lett. b, GDPR)"],
                ["Il nostro commercialista", "Contabilità e dichiarazioni. Titolare autonomo.", "Italia", "—"],
                ["Fotografi, videomaker e montatori del nostro team", "Chi lavora al vostro evento riceve orario, luogo, programma e lista delle foto; chi monta riceve i video", "Italia", "—"],
                ["Riviste, blog e concorsi", "Una selezione di foto, solo con il vostro consenso alla pubblicazione", "Dipende dalla testata", "Il vostro consenso"],
                ["Amministrazione finanziaria", "Le fatture, come chiede la legge italiana", "Italia", "—"],
                ["Il nostro avvocato", "I documenti di una controversia, solo se c'è. Titolare autonomo.", "Italia", "—"],
              ]}
            />
            <p>Non vendiamo, non affittiamo e non cediamo i vostri dati.</p>

            <h2>7. Trasferimenti fuori dall&apos;UE</h2>
            <p>Alcuni fornitori hanno sede fuori dallo Spazio economico europeo. I trasferimenti verso gli Stati Uniti si basano sull&apos;EU-US Data Privacy Framework, per cui la Commissione europea ha adottato una decisione di adeguatezza il 10 luglio 2023 (decisione di esecuzione C(2023) 4745), o sulle clausole contrattuali standard approvate dalla Commissione. I trasferimenti verso Israele e Canada si basano su decisioni di adeguatezza della Commissione europea. Per l&apos;Australia vale quanto scritto nella tabella della sezione 6.</p>
            <p>Se il quadro giuridico dei trasferimenti cambia, adotteremo misure adeguate a mantenere la protezione dei vostri dati.</p>

            <h2>8. Conservazione dei dati</h2>
            <p>Teniamo ogni tipo di dato per i periodi qui sotto. Una volta al mese controlliamo che cosa è scaduto e lo cancelliamo a mano o lo rendiamo anonimo: la cancellazione può quindi arrivare qualche settimana dopo la fine del periodo. Cancelliamo prima se ce lo chiedete e la legge lo permette.</p>
            <LegalTable
              head={["Dati", "Per quanto"]}
              rows={[
                ["Richieste che non diventano un contratto, da ogni canale, e richieste della guida", "12 mesi dalla chiusura della richiesta, e mai oltre 24 mesi dal suo arrivo. Dopo possiamo tenere solo statistiche anonime (canale, mese e anno, tipo di servizio e collezione, budget, motivo della chiusura)."],
                ["Contratto, registro della firma, piano pagamenti e pagamenti, nomi legali, dati di fatturazione, e la scheda di ciò che abbiamo venduto e consegnato (nel contratto ci sono anche il luogo e il tipo di servizio)", "10 anni dalla fine del rapporto (la più tardiva tra la consegna finale e l'ultimo pagamento), come chiedono le leggi civili e fiscali italiane; più a lungo solo durante una controversia aperta"],
                ["Tipo di cerimonia e dinamiche familiari dal questionario", "30 giorni dopo l'evento"],
                ["Il resto del questionario, compreso il luogo della cerimonia, il programma, la lista delle foto e le nostre note sulla giornata", "12 mesi dopo la consegna finale; se la prenotazione è annullata, 12 mesi dall'annullamento"],
                ["Le nostre note di lavoro interne (nomi, date e luoghi)", "Finché servono al nostro lavoro; se lo chiedete, togliamo i vostri nomi"],
                ["Telefono e profilo Instagram", "Fino alla fine del rapporto"],
                ["Indirizzo email, per le email occasionali su servizi simili", "Fino a 24 mesi dopo la fine del rapporto, o finché non vi opponete"],
                ["Indirizzo email, per novità e offerte", "Finché non revocate il consenso"],
                ["Aperture delle pagine del portale clienti", "Come la richiesta o la prenotazione a cui appartengono"],
                ["Accesso al portale clienti (il vostro link privato)", "Spento 12 mesi dopo la consegna finale, o prima se la richiesta è chiusa o la prenotazione annullata"],
                ["Galleria online", "12 mesi dopo la consegna finale"],
                ["File originali (RAW) e negativi dei rullini, che non si consegnano", "Almeno 6 mesi dopo la consegna finale; dopo possiamo cancellarli o distruggerli"],
                ["Foto e video finiti nel nostro archivio", "10 anni dalla fine del rapporto, come il contratto; quelle pubblicate come nella riga qui sotto"],
                ["Foto pubblicate", "Finché sono pubblicate, salvo revoca del consenso (sezione 5)"],
                ["Recensioni mostrate sul sito", "Finché sono pubbliche sulla piattaforma, o finché non ci chiedete di toglierle"],
                ["Invii dei moduli contati per indirizzo IP", "Fino a due ore"],
                ["Copie di sicurezza cifrate", "Le 30 copie giornaliere più recenti. Il nostro backup locale cifrato può tenere copie più vecchie; se mai si usa, le cancellazioni si rifanno prima di qualsiasi uso."],
                ["Dati statistici (GA4)", "14 mesi (impostazione di GA4); 2 mesi per età, genere e interessi"],
                ["Registrazioni delle sessioni (Clarity)", "30 giorni per le registrazioni; 9 mesi per clic e mappe di calore (impostazione predefinita di Microsoft Clarity)"],
                ["Preferenze sui cookie", `${CONSENT_DAYS} giorni (6 mesi, secondo le linee guida del Garante), sul vostro dispositivo e nel nostro registro dei consensi`],
                ["Dati del Meta Pixel (misurazione e remarketing)", "Fino a 2 anni per i dati su visite e azioni (massimo indicato nelle condizioni di Meta); i pubblici di remarketing finché non li cancelliamo"],
              ]}
            />
            <p>La vostra scelta sui cookie è registrata in un cookie di prima parte sul vostro dispositivo, con data e ora, le categorie scelte e la versione della Cookie Policy in vigore. Serve a documentare il consenso, secondo le linee guida del Garante del 10 giugno 2021.</p>
            <p>I messaggi che ci avete mandato per email, su Instagram o su WhatsApp, e le email del laboratorio fotografico con le vostre scansioni, restano in quei servizi finché non li cancelliamo a mano, alla fine degli stessi periodi. Le conversazioni su Lens &amp; Vows le conserva Lens &amp; Vows secondo la propria informativa.</p>

            <h2>9. I vostri diritti</h2>
            <p>Il GDPR (articoli 15–22) vi dà questi diritti:</p>
            <ul>
              <li><strong>Accesso</strong> (art. 15): sapere se trattiamo i vostri dati e averne una copia.</li>
              <li><strong>Rettifica</strong> (art. 16): correggere i dati inesatti o completare quelli incompleti.</li>
              <li><strong>Cancellazione</strong> (art. 17): far cancellare i vostri dati. Vi diciamo cosa cancelliamo, cosa dobbiamo tenere e fino a quando: contratto, firma, pagamenti e fatture restano per il tempo previsto dalla legge (sezione 8).</li>
              <li><strong>Limitazione</strong> (art. 18): chiederci di limitare il trattamento in alcuni casi.</li>
              <li><strong>Portabilità</strong> (art. 20): ricevere i dati che ci avete dato in un formato strutturato, di uso comune e leggibile da un computer.</li>
              <li><strong>Opposizione</strong> (art. 21): opporvi al trattamento basato sul legittimo interesse e, in qualsiasi momento, alle email sui nostri servizi.</li>
              <li><strong>Revoca del consenso</strong>: in qualsiasi momento, per tutto ciò che si basa sul consenso (cookie, novità e offerte, pubblicazione delle foto), senza toccare quanto fatto prima.</li>
            </ul>
            <p>Per esercitare questi diritti scrivete a <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. Rispondiamo entro un mese, come chiede il GDPR.</p>
            <p>Avete anche il diritto di proporre reclamo al Garante per la protezione dei dati personali:</p>
            <p>
              Garante per la protezione dei dati personali<br />
              Piazza Venezia, 11 — 00187 Roma<br />
              Sito: <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">www.garanteprivacy.it</a><br />
              Email: {GARANTE_EMAIL} · PEC: {GARANTE_PEC}
            </p>

            <h2>10. Cookie</h2>
            <p>Il nostro sito usa cookie e tecnologie simili. Per le informazioni sui cookie che usiamo, a cosa servono e quanto durano, vedete la nostra <Link href="/cookie-policy">Cookie Policy</Link>. Potete cambiare le vostre preferenze in qualsiasi momento dal link &quot;Cookie Preferences&quot; in fondo al sito.</p>

            <h2>11. Proprietà intellettuale e diritto d&apos;autore</h2>
            <p>Tutte le fotografie, le immagini, i testi, gli elementi grafici, i loghi e gli altri contenuti pubblicati su questo sito sono di proprietà esclusiva di Alex Cinisi Photography e sono protetti dalla legge italiana (legge 633/1941 sul diritto d&apos;autore) e dai trattati internazionali sulla proprietà intellettuale.</p>
            <p>Non è consentito copiare, riprodurre, distribuire, ripubblicare, scaricare, mostrare, pubblicare o trasmettere i contenuti di questo sito in alcuna forma o con alcun mezzo senza il consenso scritto di Alex Cinisi Photography.</p>
            <p>Le fotografie mostrate su questo sito sono pubblicate con il consenso dei clienti ritratti. Ogni uso non autorizzato è vietato e può comportare azioni legali.</p>

            <h2>12. Misure di sicurezza</h2>
            <p>Adottiamo misure tecniche e organizzative adeguate a proteggere i vostri dati da accessi, modifiche, divulgazioni o distruzioni non autorizzate. Tra queste:</p>
            <ul>
              <li>cifratura HTTPS di tutti i dati in transito, sul sito e nel portale clienti;</li>
              <li>dischi cifrati sui nostri computer; nel nostro sistema i contatti sono salvati cifrati;</li>
              <li>il nostro portale clienti su un nostro server in Italia, raggiungibile solo con un collegamento protetto, con un link privato per ogni prenotazione che possiamo spegnere in qualsiasi momento;</li>
              <li>accesso ai dati personali limitato al Titolare; i collaboratori ricevono solo quello che dice la sezione 6;</li>
              <li>i messaggi preparati con l&apos;IA li legge e li manda sempre una persona; partono da sole solo le email di servizio, per esempio per confermare che la richiesta è arrivata, che il contratto è firmato o che un pagamento o un rimborso è andato a buon fine;</li>
              <li>copie di sicurezza cifrate, con il ripristino provato;</li>
              <li>un registro di ogni modifica ai dati nel nostro sistema;</li>
              <li>una verifica della sicurezza ogni sei mesi.</li>
            </ul>
            <p>Se una violazione dei dati mette a rischio i vostri diritti, la notifichiamo al Garante entro 72 ore e, se il rischio è elevato, ve lo comunichiamo senza ritardo.</p>

            <h2>13. Familiari, invitati e bambini</h2>
            <p>Se ci date nomi e ruoli di familiari o invitati, o il nome della persona a cui fate la proposta o di chi vi aiuta, li usiamo solo per preparare e fotografare la vostra giornata, e li cancelliamo con il questionario (sezione 8). Se ci raccontate una situazione familiare delicata, la usiamo solo per rispettarla quel giorno, e la cancelliamo al primo controllo mensile dopo 30 giorni dall&apos;evento: diteci solo quello che ci aiuta. Fate loro sapere che vale questa informativa (dopo la sorpresa, se c&apos;è): hanno i vostri stessi diritti (sezione 9).</p>
            <p>I nostri servizi li prenotano adulti. Quando si festeggia un minore, il genitore che firma ci dà nome ed età del bambino o della bambina, e decide su ogni pubblicazione. Non raccogliamo consapevolmente altri dati di minori; se pensate che sia successo, scriveteci e li cancelleremo subito.</p>

            <h2>14. Modifiche a questa informativa</h2>
            <p>Possiamo aggiornare questa informativa per cambiamenti del nostro modo di lavorare o della legge. Ogni aggiornamento sarà pubblicato su questa pagina, con la data di aggiornamento e la versione nuove.</p>

            <h2>15. Contatti</h2>
            <p>Per domande su questa informativa o sui vostri dati:</p>
            <p>
              Alex Cinisi Photography<br />
              Email: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><br />
              PEC: {LEGAL_PEC}<br />
              Indirizzo: Via Enrico Fermi, 45 — 90010 Ficarazzi (PA), Italia<br />
              P.IVA: IT06799650822
            </p>

          </div>
        </div>
      </section>
    </main>
  )
}
