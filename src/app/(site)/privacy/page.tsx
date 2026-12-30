import type { Metadata } from 'next'
import Link from 'next/link'
import LegalTable from '@/components/LegalTable'
import { ANALYTICS_NOTICE_LIVE, CONSENT_DAYS } from '@/lib/consent'
import { GARANTE_EMAIL, GARANTE_PEC, LEGAL_EMAIL, LEGAL_PEC, PRIVACY_URL, PRIVACY_VERSION, privacyUpdated } from '@/lib/legal'

// Stesso testo di /it/privacy: ogni modifica va fatta nelle due lingue.
export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Alex Cinisi Photography. Information about data collection, cookies, and your rights under GDPR.',
  robots: 'noindex, follow',
  alternates: {
    canonical: PRIVACY_URL.en,
    languages: { en: PRIVACY_URL.en, it: PRIVACY_URL.it, 'x-default': PRIVACY_URL.en },
  },
}

export default function PrivacyPage() {
  return (
    <main>
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link href="/">Home</Link>
        <span>›</span>
        <span>Privacy Policy</span>
      </div>

      <section className="legal-page">
        <div className="legal-max">
          <h1 className="legal-title">Privacy Policy</h1>
          <p className="legal-meta">Last updated: {privacyUpdated('en-GB')} &middot; Policy version:&nbsp;{PRIVACY_VERSION} &middot; <Link href="/it/privacy" hrefLang="it" lang="it">Italiano</Link></p>

          <div className="legal-body">

            <h2>1. Data Controller</h2>
            <p>
              Alex Cinisi Photography<br />
              Via Enrico Fermi, 45<br />
              90010 Ficarazzi (PA), Italy<br />
              P.IVA: IT06799650822<br />
              Email: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><br />
              PEC: {LEGAL_PEC}<br />
              Website: alexcinisiphotography.com
            </p>
            <p>(Hereinafter &quot;we&quot;, &quot;us&quot;, &quot;our&quot;, or &quot;the Data Controller&quot;.)</p>
            <p>We have not appointed a Data Protection Officer, as the law does not require one for our activity.</p>

            <h2>2. What This Policy Covers</h2>
            <p>This Privacy Policy explains how we collect, use, store and protect your personal data when you:</p>
            <ul>
              <li>visit our website;</li>
              <li>send us an enquiry, through our contact form, by email, on Instagram or WhatsApp, or through a booking platform;</li>
              <li>use our client portal to view a proposal, sign a contract, fill in a questionnaire or follow your payment plan;</li>
              <li>book our services and receive your photographs and films.</li>
            </ul>
            <p>It is provided in accordance with Articles 13 and 14 of the EU General Data Protection Regulation (Regulation 2016/679, &quot;GDPR&quot;) and Italian Legislative Decree 196/2003, as amended by Legislative Decree 101/2018.</p>

            <h2>3. Data We Collect</h2>

            <h3>3a. When you send us an enquiry</h3>
            <ul>
              <li>Your name and your partner&apos;s name</li>
              <li>Email address, and phone number and Instagram handle if you share them</li>
              <li>Date, venue and type of event, number of guests, and your wedding planner if you have one</li>
              <li>Your budget, if you tell us</li>
              <li>Your message, and the service you are interested in</li>
              <li>How you found us, if you tell us</li>
              <li>From our contact form: the page you wrote from and the page you came from, how long you were on the page, your language, browser and type of device, and your approximate location (city, region and country, derived from your IP address)</li>
              <li>If you ask for our guide to getting married in Sicily: your name, your email address and, if you tell us, the year of your wedding, which we use to send it to you and to reply if you write back</li>
            </ul>

            <h3>3b. When you use the client portal</h3>
            <p>We are moving from an external client portal to our own. The points below describe our own portal, at clients.alexcinisiphotography.com. If your link opens the external portal, your data is handled there by the provider listed in section 6.</p>
            <ul>
              <li>The proposal we prepare for you, the options you choose, and your reason if you decline (optional)</li>
              <li>The date and time the proposal and contract pages are first and last opened, so we know whether you have seen them. We do not record openings of our emails and use no tracking pixels: clicking a link in an email simply counts as opening the portal page.</li>
              <li>Your IP address is used briefly in memory to protect the portal from abuse (limiting repeated attempts) and is not stored, except in the signature record below, which starts when you fill in your details for the contract.</li>
              <li>While you read and sign a contract, your browser remembers how far you have read and a few technical details, only until you close the tab.</li>
            </ul>

            <h3>3c. When you book with us</h3>
            <ul>
              <li>Legal names, address, tax code, email and phone number of the people who sign the contract, their Instagram handle if they share it, the name the invoice is made out to, and company details if a company books</li>
              <li>The signature record: the text you signed, the name you typed, the choices you made (including the one about publishing your photographs), date and time, and IP address. In our own portal we also record that you read the contract to the end, your browser, and a digital fingerprint of the document. We keep it to prove the signature.</li>
              <li>Your payment plan, the payments made and any refunds. We never see or store your card details: payments are handled by the payment providers listed below.</li>
              <li>From your questionnaire: timeline of the day, places and addresses, type of ceremony, your wedding planner, the shot list, the names and roles of the family members and guests you want photographed, and any delicate family situation you want us to know about. For couple sessions and proposals, also how you met, what you will wear and anything that makes you uncomfortable in front of the camera; for a proposal, the name of the person you are proposing to and of anyone helping you. For baptisms, communions and birthdays, the name and age of the person celebrated, and the parents&apos; names.</li>
              <li>The photographs and films we create at your event</li>
            </ul>

            <h3>3d. Data collected automatically on our website</h3>
            <p>When you browse our website, the following data may be collected through cookies and similar technologies (only after you provide consent{ANALYTICS_NOTICE_LIVE && ", except Google Analytics for visitors from Australia, as explained in Section 4"}):</p>
            <ul>
              <li>IP address (anonymised by Google Analytics 4)</li>
              <li>Browser type and version</li>
              <li>Device type and operating system</li>
              <li>Pages visited, time on page, and navigation path</li>
              <li>Referring URL</li>
              <li>Approximate geographic location (city-level, derived from IP)</li>
              <li>Click, scroll, and interaction patterns (via Microsoft Clarity session recordings)</li>
              <li>Advertising-related data: clicks on our Meta advertisements, browsing actions on our website following an ad click, and engagement events such as form submissions or contact actions (via Meta Pixel, only with marketing cookie consent)</li>
              <li>Estimated age, gender and interests, in aggregated form, if you are signed in to Google and have ads personalisation turned on in your Google account (via Google signals)</li>
            </ul>
            <p>Vercel, which hosts our website, also counts visits and measures page speed for us, for all visitors and without advertising or tracking cookies. It records the page opened, the page you came from, your browser, device and operating system, connection speed and approximate location. Visits are told apart by a code that lasts no more than 24 hours, and are not linked to your name or IP address.</p>
            <p>Our own client portal does not use analytics, advertising or tracking cookies.</p>

            <h3>3e. Special categories of data</h3>
            <p>The type of ceremony and its places (for example a church wedding, a baptism or a communion) may reveal religious beliefs, which the GDPR protects as a special category of data (Article 9). We ask for them in the questionnaire only to prepare and photograph your day: we use them only for that and share them only with the collaborators working at the event, besides the providers that run our systems (section 6). We delete the type of ceremony you choose in the questionnaire at our first monthly check after 30 days from the event; if you book us for a baptism or a communion, the contract names the service and is kept for 10 years (section 8); the place of the ceremony is part of the plan of your day, and we keep it as long as the rest of the plan (section 8).</p>
            <p>We do not ask for health data. Please do not include it in your messages or questionnaire; if you do, we will use it only to organise your day and delete it with the questionnaire details (section 8).</p>
            <p>Our online galleries do not use facial recognition: we process no biometric data.</p>

            <h2>4. Purposes and Legal Bases</h2>
            <LegalTable
              head={["Purpose", "Data involved", "Legal basis (GDPR)"]}
              rows={[
                ["Responding to your enquiry and preparing a proposal", "Enquiry data (3a)", "Art. 6(1)(b), pre-contractual measures at your request"],
                ["Understanding how couples find us", "Your answer to \"How did you find me?\", if you give one", "Art. 6(1)(f), legitimate interest in knowing which channels bring enquiries"],
                ["Understanding the context of your enquiry, such as the right time to reply, and which pages bring enquiries", "Page you write from, page you came from, time on the page, browser, device, language, approximate location", "Art. 6(1)(f), legitimate interest in replying usefully and improving our website"],
                ["Showing your proposal in the client portal and recording page openings", "Portal data (3b)", "Art. 6(1)(b), pre-contractual measures"],
                ["Sending you our guide, if you ask for it", "Name, email address, year of the wedding if you tell us", "Art. 6(1)(b), at your request"],
                ["Protecting the portal from abuse", "IP address, in memory only", "Art. 6(1)(f), legitimate interest in security"],
                ["Protecting our website forms from bots and abuse", "IP address, technical data about your browser", "Art. 6(1)(f), legitimate interest in security"],
                ["Contract, signature and payments", "Booking data (3c)", "Art. 6(1)(b), performance of the contract"],
                ["Proving the signature of the contract", "Signature record", "Art. 6(1)(f), legitimate interest in proving the agreement"],
                ["Organising your day: timeline, places, shot list", "Questionnaire", "Art. 6(1)(b), performance of the contract"],
                ["Family members, guests, the person you are proposing to and people helping you: the shot list, the parents' names, delicate family situations", "Names, roles and what you tell us", "Art. 6(1)(f), legitimate interest in photographing the people you ask for and respecting your family on the day"],
                ["Type of ceremony and religious places", "Questionnaire", "Art. 6(1)(b), the contract"],
                ["Publishing photographs in our portfolio, on our website, blog and social media, in promotional material, and in magazines and competitions", "Photographs and films of you", "Art. 6(1)(a), your consent given in the contract (and Art. 96 of the Italian Copyright Law)"],
                ["Showing on our website the reviews you have published on a review platform", "Your name and review, as you published them", "Art. 6(1)(f), legitimate interest in showing public reviews; you can ask us to remove yours at any time"],
                ["Occasional emails about services similar to those you bought", "Your email address", "Art. 130(4) of the Italian Privacy Code; you can object at any time"],
                ["News and occasional offers by email", "Your email address", "Art. 6(1)(a), your consent, given with an optional checkbox when you sign; you can withdraw it at any time"],
                ["Invoicing and accounting", "Billing data", "Art. 6(1)(c), legal obligation"],
                ["Backups and security of our systems", "All data we hold, encrypted", "Art. 6(1)(f), legitimate interest in security (Art. 32 GDPR)"],
                ["Website analytics (understanding traffic and behaviour)", "Browsing data, cookies", "Art. 6(1)(a), your explicit consent"],
                ...(ANALYTICS_NOTICE_LIVE ? [["Website analytics for visitors from Australia (Google Analytics, without advertising features)", "Pages viewed, device, approximate location", "Art. 6(1)(f), legitimate interest in understanding how the website is used. You can object at any time, from the banner or from \"Cookie Preferences\""]] : []),
                ["Counting visits and measuring page speed", "The data listed in 3d for Vercel", "Art. 6(1)(f), legitimate interest in knowing how our website is used and works"],
                ["Keeping proof of your cookie consent, and counting refusals", "A random number, date and time, categories accepted, Cookie Policy version, country and, if you change your mind, when. No IP address and no browser details. For refusals, only a daily count", "Art. 6(1)(c), legal obligation to demonstrate consent (Art. 7(1) GDPR)"],
                ["Session recordings and heatmaps (improving user experience)", "Interaction data, pages viewed", "Art. 6(1)(a), your explicit consent"],
                ["Website functionality (essential cookies)", "Technical cookies", "Art. 6(1)(f), legitimate interest"],
                ["Measuring effectiveness of our advertising on Meta platforms (Facebook, Instagram)", "Browsing data, advertising click data, form interaction events; when you send a form, also your email address, phone number and name in hashed form (SHA-256), your IP address and browser, sent from our server to Meta", "Art. 6(1)(a), your explicit consent"],
                ["Measuring our advertising on Google and showing it to people who have visited this website, when we run ads on Google", "Browsing data, advertising identifiers", "Art. 6(1)(a), your explicit consent"],
                ["Building remarketing audiences for Meta advertising campaigns", "Browsing behaviour, advertising identifiers", "Art. 6(1)(a), your explicit consent"],
                ["Compliance with legal obligations", "All data as needed", "Art. 6(1)(c), legal obligation"],
                ["Establishing, exercising or defending a legal claim", "The contract and the data related to the dispute", "Art. 6(1)(f), legitimate interest in defending our rights"],
              ]}
            />
            <p>Providing your data for an enquiry or a booking is voluntary, but without it we cannot answer you or provide the service.</p>
            <p>You may withdraw your consent at any time: for cookies through the &quot;Cookie Preferences&quot; link in our website footer, for anything else by writing to us. Withdrawing consent does not affect the lawfulness of processing carried out before.</p>

            <h2>5. How We Use Your Data</h2>
            <p>We use the data collected to:</p>
            <ul>
              <li>respond to your enquiry and prepare a personalised proposal;</li>
              <li>prepare your contract and payment plan, and organise your day;</li>
              <li>photograph and film your event, and deliver your gallery and products;</li>
              <li>communicate with you about availability, planning and logistics;</li>
              <li>analyse website traffic to improve our site and services;</li>
              <li>comply with legal and tax obligations.</li>
            </ul>
            <p>We use AI-assisted writing tools to draft some of our messages, both to couples who write to us and to clients who have booked, and to organise our work notes. When the first reply to an enquiry is drafted automatically, the tool does not receive the email address and phone number you enter in the form; an automatic filter also removes email addresses and most phone numbers from the text of your message, but it may miss some. In the other cases, the text of a message you sent us may reach it as you wrote it. A person always reviews and sends the messages drafted this way.</p>
            <p>We do not use automated decision-making or profiling that produces legal effects on you.</p>

            <h3>Publication of your photographs</h3>
            <p>With your consent in the contract, we may publish a selection of photographs and films of your day in our portfolio, on our website, blog and social media and in promotional material, and submit them to magazines and competitions. You can refuse it at no extra cost, when you sign or by writing to us before you sign, and you can withdraw it at any time afterwards: we will stop publishing new content and remove the existing posts from our own website and channels within 30 days. Content that others have already shared, or material already printed or sent to magazines and competitions, may be beyond our control. We avoid images in which children can be clearly identified, unless their parents or guardians authorise them. Baptisms, communions and birthdays are published only with the explicit authorisation of the person who signs. Without a withdrawal, published posts stay online with no time limit.</p>

            <h2>6. Data Recipients and Processors</h2>
            <p>Your data is shared only with the recipients below, and only with the data each one needs. Our technology providers act as data processors on our behalf, under their data processing terms; those marked &quot;independent controller&quot; decide how to use the data under their own privacy policy. Our print laboratory, our film laboratory and the collaborators of our team receive the data only to do the work we ask of them.</p>
            <LegalTable
              head={["Recipient", "Role", "Location", "Safeguard"]}
              rows={[
                ["Google (Google Workspace: email and calendar)", "Our business email, where our film laboratory also sends us the scans of your rolls; the calendar with your names, the date you asked us about, and the time, place, plan and shot list of your day", "United States", "EU-US Data Privacy Framework"],
                ["Resend", "Delivery of contact form submissions to our inbox, of the automatic confirmation to you, and of our guide if you ask for it", "United States", "EU-US Data Privacy Framework; Standard Contractual Clauses"],
                ["Cloudflare", "Domain, security, the check that protects our website forms from bots (Turnstile), and the secure connection to our own client portal, which runs on our own server in Italy", "United States", "EU-US Data Privacy Framework; Standard Contractual Clauses"],
                ["Anthropic Ireland, Limited", "AI-assisted drafting of our messages and work notes, as described in section 5. Independent controller for its own service.", "Ireland (EU); data transferred to the United States", "Standard Contractual Clauses"],
                ["Stripe", "Card and online payments. Independent controller for fraud prevention.", "Ireland (EU) and United States", "EU-US Data Privacy Framework"],
                ["PayPal", "Payments, if you choose PayPal. Independent controller.", "Luxembourg (EU)", "—"],
                ["SumUp", "Card payments in person. Independent controller.", "European Union", "—"],
                ["Aruba PEC", "Electronic invoicing and its legal storage", "Italy", "—"],
                ["Aruba (Aruba Drive)", "Online storage of your photograph and film files. Not used if you choose the PRIVATE/NDA option.", "Italy", "—"],
                ["Our print laboratory", "The photographs for the albums and prints you order", "Italy", "—"],
                ["Our film laboratory", "The rolls of film from your day or session, if any, to develop and scan them, with the PRIVATE/NDA option too", "Italy", "—"],
                ["Our bank", "Payments by bank transfer. Independent controller.", "Italy", "—"],
                ["Pic-Time", "Online galleries for delivering your photographs and films", "Israel", "European Commission adequacy decision"],
                ["Tailscale", "Private network that lets us reach our own systems from our devices", "United States or Canada", "Standard Contractual Clauses"],
                ["GitHub", "Private storage of our internal work notes (names, dates and venues; never contact details or amounts). Independent controller.", "United States", "EU-US Data Privacy Framework; Standard Contractual Clauses"],
                ["Apple (iCloud)", "Encrypted copies of our backups, which Apple cannot read; phone notifications without names", "Ireland (EU)", "—"],
                ["Meta Platforms Ireland Ltd.", "Instagram and WhatsApp messages you send us; our social media pages; advertising measurement, remarketing audiences and ad optimisation (Meta Pixel). Independent controller for its platforms.", "Ireland (EU); data may be transferred to the United States", "EU-US Data Privacy Framework"],
                ["Lens & Vows", "If you booked through Lens & Vows: the platform where you booked and paid. Independent controller.", "Portugal (EU)", "—"],
                ["Matrimonio.com", "If you wrote to us through Matrimonio.com: the platform where you sent your request. Independent controller.", "Spain (EU)", "—"],
                ["Google (Google Analytics 4, Google Tag Manager)", "Website analytics, tag management and, with your consent, advertising measurement and audiences", "United States", "EU-US Data Privacy Framework"],
                ["Microsoft Corporation (Clarity)", "Heatmaps and session recordings", "United States", "EU-US Data Privacy Framework"],
                ["Vercel Inc.", "Website hosting, visit counts and page speed", "United States", "EU-US Data Privacy Framework"],
                ["Upstash", "Database for the cookie consent record, and for counting form submissions per IP address for a short time, to block abuse", "Ireland (EU); the company is based in the United States", "EU-US Data Privacy Framework; Standard Contractual Clauses"],
                ["Canva", "Layouts of our social media posts, with photographs you have agreed to publish", "Australia", "Standard Contractual Clauses"],
                ["Sanity", "Website content management, and delivery of the images you see on our website, for which it receives your IP address", "Norway (EEA) and United States", "EEA member; Standard Contractual Clauses"],
                ["Cal.com", "Scheduling a call with us, if you book one", "United States", "EU-US Data Privacy Framework; Standard Contractual Clauses"],
                ["Client portal provider (until your booking moves to our own portal)", "Quotes, contracts, questionnaires and payment schedules", "Australia", "No adequacy decision: transfer necessary for the performance of your contract (Art. 49(1)(b) GDPR)"],
                ["Our accountant", "Accounting and tax returns. Independent controller.", "Italy", "—"],
                ["Photographers, videographers and video editors of our team", "Those working at your event receive its time, place, plan and shot list; editors receive the footage", "Italy", "—"],
                ["Magazines, blogs and competitions", "A selection of photographs, only with your consent to publication", "Depends on the publication", "Your consent"],
                ["Tax authorities", "Invoices, as required by Italian law", "Italy", "—"],
                ["Our lawyer", "The documents of a dispute, only if there is one. Independent controller.", "Italy", "—"],
              ]}
            />
            <p>We do not sell, rent or trade your personal data.</p>

            <h2>7. International Data Transfers</h2>
            <p>Some providers are based outside the European Economic Area. Transfers to the United States rely on the EU-US Data Privacy Framework, for which the European Commission adopted an adequacy decision on 10 July 2023 (Commission Implementing Decision C(2023) 4745), or on the Standard Contractual Clauses approved by the European Commission. Transfers to Israel and Canada rely on adequacy decisions of the European Commission. For Australia, see the table in section 6.</p>
            <p>Should the legal framework for international transfers change, we will take appropriate measures to ensure continued adequate protection of your data.</p>

            <h2>8. Data Retention</h2>
            <p>We keep each kind of data for the periods below. Once a month we check what has expired and delete it by hand or make it anonymous, so a deletion may come a few weeks after the end of the period. We delete it earlier if you ask and the law allows it.</p>
            <LegalTable
              head={["Data", "Retention period"]}
              rows={[
                ["Enquiries that do not lead to a contract, from any channel, and requests for our guide", "12 months after the enquiry is closed, and never more than 24 months after it arrived. After that we may keep only anonymous statistics (channel, month and year, type of service and collection, budget, reason it was closed)."],
                ["Contract, signature record, payment plan and payments, legal names, billing details, and the record of what we sold and delivered (the contract also names the venue and the type of service)", "10 years after the end of our relationship (the later of the final delivery and the last payment), as required by Italian civil and tax law; longer only during an open dispute"],
                ["Type of ceremony and family dynamics from the questionnaire", "30 days after the event"],
                ["The rest of the questionnaire, including the place of the ceremony, the timeline, the shot list and our notes on your day", "12 months after the final delivery; if the booking is cancelled, 12 months after the cancellation"],
                ["Our internal work notes (names, dates and venues)", "As long as we need them for our work; we remove your names if you ask"],
                ["Phone number and Instagram handle", "Until the end of our relationship"],
                ["Email address, for occasional emails about similar services", "Up to 24 months after the end of our relationship, or until you object"],
                ["Email address, for news and offers", "Until you withdraw your consent"],
                ["Openings of the client portal pages", "As the enquiry or the booking they belong to"],
                ["Access to the client portal (your private link)", "Switched off 12 months after the final delivery, or earlier if your enquiry is closed or your booking is cancelled"],
                ["Online gallery", "12 months after the final delivery"],
                ["Original files (RAW) and film negatives, which are not delivered", "At least 6 months after the final delivery; after that we may delete or destroy them"],
                ["Edited photographs and films in our archive", "10 years after the end of our relationship, like the contract; published ones as in the row below"],
                ["Published photographs", "As long as they are published, unless you withdraw your consent (section 5)"],
                ["Reviews shown on our website", "As long as they are public on the platform, or until you ask us to remove them"],
                ["Form submissions counted per IP address", "Up to two hours"],
                ["Encrypted backups", "The 30 most recent daily copies. Our local encrypted backup may keep older copies; if it is ever used, deletions are applied again before any use."],
                ["Analytics data (GA4)", "14 months (configured in GA4 settings); 2 months for age, gender and interests"],
                ["Session recordings (Clarity)", "30 days for recordings; 9 months for clicks and heatmaps (Microsoft Clarity default)"],
                ["Cookie consent preferences", `${CONSENT_DAYS} days (6 months, per Italian Data Protection Authority guidelines), on your device and in our consent record`],
                ["Meta Pixel data (advertising measurement, remarketing)", "Up to 2 years for the data on your visits and actions (maximum set by Meta's terms); remarketing audiences until we delete them"],
              ]}
            />
            <p>Your cookie consent choice is recorded as a first-party cookie on your device, containing a timestamp, the categories you selected, and the version of our Cookie Policy in effect at the time. This serves as a documentable record of your consent in accordance with the Italian Data Protection Authority&apos;s guidelines of 10 June 2021.</p>
            <p>Messages you sent us by email, Instagram or WhatsApp, and our film laboratory&apos;s emails with your scans, stay in those services until we delete them by hand, at the end of the same periods. Conversations on Lens &amp; Vows are kept by Lens &amp; Vows under its own policy.</p>

            <h2>9. Your Rights</h2>
            <p>Under the GDPR (Articles 15–22), you have the following rights:</p>
            <ul>
              <li><strong>Access</strong> (Art. 15): to know whether we process your data and obtain a copy.</li>
              <li><strong>Rectification</strong> (Art. 16): to correct inaccurate data or complete incomplete data.</li>
              <li><strong>Erasure</strong> (Art. 17): to have your data deleted. We will tell you what we delete, what we must keep and until when: contract, signature, payments and invoices are kept for the period required by law (section 8).</li>
              <li><strong>Restriction</strong> (Art. 18): to have us limit processing in certain circumstances.</li>
              <li><strong>Portability</strong> (Art. 20): to receive the data you gave us in a structured, commonly used, machine-readable format.</li>
              <li><strong>Objection</strong> (Art. 21): to object to processing based on legitimate interest, and at any time to emails about our services.</li>
              <li><strong>Withdrawal of consent</strong>: at any time, for anything based on your consent (cookies, news and offers, publication of your photographs), without affecting what was done before.</li>
            </ul>
            <p>To exercise any of these rights, write to <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. We will reply within one month, as required by the GDPR.</p>
            <p>You also have the right to lodge a complaint with the Italian Data Protection Authority:</p>
            <p>
              Garante per la protezione dei dati personali<br />
              Piazza Venezia, 11 — 00187 Roma<br />
              Website: <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer">www.garanteprivacy.it</a><br />
              Email: {GARANTE_EMAIL} · PEC: {GARANTE_PEC}
            </p>

            <h2>10. Cookies</h2>
            <p>Our website uses cookies and similar technologies. For detailed information about the cookies we use, their purpose, and duration, please see our <Link href="/cookie-policy">Cookie Policy</Link>.</p>
            <p>You can manage your cookie preferences at any time by clicking the &quot;Cookie Preferences&quot; link in our website footer.</p>

            <h2>11. Intellectual Property and Copyright</h2>
            <p>All photographs, images, text, graphic elements, logos, and other content published on this website are the exclusive property of Alex Cinisi Photography and are protected by Italian law (Law 633/1941 on Copyright) and international intellectual property treaties.</p>
            <p>You may not copy, reproduce, distribute, republish, download, display, post, or transmit any of the content on this website in any form or by any means without the prior written consent of Alex Cinisi Photography.</p>
            <p>Photographs displayed on this website are shown with the consent of the clients depicted. Any unauthorised use of these images is strictly prohibited and may result in legal action.</p>

            <h2>12. Security Measures</h2>
            <p>We implement appropriate technical and organisational measures to protect your personal data against unauthorised access, alteration, disclosure or destruction. These include:</p>
            <ul>
              <li>HTTPS encryption for all data in transit, on the website and in the client portal;</li>
              <li>encrypted disks on our computers; in our own system, contact details are stored encrypted;</li>
              <li>our own client portal on our server in Italy, reachable only through a secure connection, with a private link for each booking that we can switch off at any time;</li>
              <li>access to personal data limited to the Data Controller; our collaborators receive only what section 6 says;</li>
              <li>messages drafted with AI always read and sent by a person; only service emails leave automatically, for example to confirm that your enquiry has arrived, that your contract is signed, or that a payment or a refund has gone through;</li>
              <li>encrypted backups, with restoring tested;</li>
              <li>a record of every change made to the data in our own system;</li>
              <li>a security review every six months.</li>
            </ul>
            <p>If a data breach occurs that puts your rights at risk, we will notify the Italian Data Protection Authority within 72 hours and, if the risk is high, inform you without delay.</p>

            <h2>13. Family Members, Guests and Children</h2>
            <p>If you give us the names and roles of family members or guests, or the name of the person you are proposing to or of someone helping you, we use them only to prepare and photograph your day, and delete them with the questionnaire (section 8). If you tell us about a delicate family situation, we use it only to respect it on the day, and delete it at our first monthly check after 30 days from the event: please share only what helps us. Please let them know that this policy applies (after the surprise, if there is one); they have the same rights as you (section 9).</p>
            <p>Our services are booked by adults. When the person celebrated is a child, the parent who signs gives us the child&apos;s name and age, and decides about any publication. We do not knowingly collect other data from minors; if you believe we have, please contact us and we will promptly delete it.</p>

            <h2>14. Changes to This Policy</h2>
            <p>We may update this Privacy Policy to reflect changes in our practices or applicable legislation. Any updates will be published on this page with a revised &quot;Last updated&quot; date and policy version.</p>

            <h2>15. Contact</h2>
            <p>For any questions about this Privacy Policy or your personal data:</p>
            <p>
              Alex Cinisi Photography<br />
              Email: <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a><br />
              PEC: {LEGAL_PEC}<br />
              Address: Via Enrico Fermi, 45 — 90010 Ficarazzi (PA), Italy<br />
              P.IVA: IT06799650822
            </p>

          </div>
        </div>
      </section>
    </main>
  )
}
