import { escapeHtml } from '@/lib/escape-html';
import { STUDIO_EMAIL } from '@/lib/studio';
import { containsWebAddress } from '@/lib/web-address';

// La conferma automatica alla coppia. Testo approvato da Alex il 28/12/2026.
// Dice solo che il messaggio è arrivato e quando risponde Alex: data, collezioni,
// cifre e domande sono della sua prima risposta.
// L'oggetto non deve mai contenere "New Wedding Enquiry": è quello con cui l'AIOS
// riconosce le richieste. Nessuna immagine, font o pixel da fuori: lo dice /privacy.

const SUBJECT = 'I have your message · Alex Cinisi Photography';
const SITE_URL = 'https://alexcinisiphotography.com';
const JOURNAL_URL = `${SITE_URL}/journal`;

// Il nome su una riga, o null se manca. "N/A" lo manda AdsForm, che non chiede il partner.
export function cleanName(value: string): string | null {
  const name = value.replace(/\s+/g, ' ').trim();
  return /\p{L}/u.test(name) && !/^n\/a$/i.test(name) ? name : null;
}

// Un nome da usare nel saluto alla coppia: mai un indirizzo web, v. web-address.ts
function usableName(value: string): string | null {
  const name = cleanName(value);
  return name && !containsWebAddress(name) ? name : null;
}

function greetingFor(name: string, partnerName: string): string {
  const first = usableName(name);
  if (!first) return 'Hi there,';
  const partner = usableName(partnerName);
  return partner ? `Hi ${first} & ${partner},` : `Hi ${first},`;
}

const paragraph = 'margin:0 0 20px;';
const link = 'color:#7a6c56;text-decoration:underline;';

// La firma di Gmail di Alex, uguale a quella delle sue risposte: se la cambia in Gmail,
// va cambiata anche qui. Gli spazi &nbsp; tengono interi i nomi quando la riga va a capo.
const signatureLink = 'font-size:12px;color:#1e1d1b;text-decoration:none;';
const signatureHtml = `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 0;border-collapse:separate;"><tr><td align="left"><div style="padding:32px;border:0.5px solid #0b0b0b;border-radius:12px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="font-family:Helvetica,Arial,sans-serif;font-size:16px;font-weight:400;line-height:1.5;">
<tr><td style="padding:0 0 6px;"><span style="font-size:16px;letter-spacing:4px;color:#1e1d1b;">ALEX&nbsp;CINISI</span></td></tr>
<tr><td style="padding:0 0 10px;border-bottom:1px solid #b8a88a;"><span style="font-size:11px;letter-spacing:2px;color:#7a7672;">WEDDING PHOTOGRAPHER&nbsp;· SICILY&nbsp;&amp;&nbsp;WORLDWIDE</span></td></tr>
<tr><td style="padding:10px 0 2px;"><a href="${SITE_URL}" style="${signatureLink}">alexcinisiphotography.com</a></td></tr>
<tr><td style="padding:0 0 2px;"><a href="mailto:${STUDIO_EMAIL}" style="${signatureLink}">${STUDIO_EMAIL}</a></td></tr>
<tr><td style="padding:0 0 10px;"><a href="https://www.instagram.com/alexcinisi" style="${signatureLink}">@alexcinisi</a>&nbsp;<span style="font-size:12px;color:#7a7672;">&nbsp;·&nbsp;Palermo, Sicilia</span></td></tr>
<tr><td style="padding:0;"><span style="font-size:11px;letter-spacing:1.5px;color:#b8a88a;">PUBLISHED IN VOGUE&nbsp;ITALIA&nbsp;· LE&nbsp;POINT&nbsp;· MARIE&nbsp;CLAIRE&nbsp;· L’OFFICIEL</span></td></tr>
</table>
</div></td></tr></table>`;
const signatureText = `ALEX CINISI
WEDDING PHOTOGRAPHER · SICILY & WORLDWIDE
${SITE_URL}
${STUDIO_EMAIL}
@alexcinisi · Palermo, Sicilia
PUBLISHED IN VOGUE ITALIA · LE POINT · MARIE CLAIRE · L’OFFICIEL`;

export function clientEmail({ name, partnerName }: { name: string; partnerName: string }) {
  const greeting = greetingFor(name, partnerName);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>${SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td align="left" style="padding:0 0 24px;border-bottom:1px solid #dedbd6;font-family:'Red Hat Display','Helvetica Neue',Helvetica,Arial,sans-serif;font-weight:400;font-size:12px;line-height:1;letter-spacing:.32em;text-transform:uppercase;color:#1e1d1b;">Alex Cinisi Photography</td></tr>
<tr><td align="left" style="padding:32px 0 12px;font-family:Jost,'Helvetica Neue',Helvetica,Arial,sans-serif;font-weight:300;font-size:16px;line-height:1.8;color:#3a3835;word-break:break-word;overflow-wrap:anywhere;">
<p style="${paragraph}">${escapeHtml(greeting)}</p>
<p style="${paragraph}">I have your message, and I'll read it myself. Thank you for getting in touch.</p>
<p style="${paragraph}">You'll hear from me personally, usually within one working day.</p>
<p style="${paragraph}">Until then, you'll find other couples' weddings <a href="${JOURNAL_URL}" style="${link}">in the Journal</a>.</p>
<p style="${paragraph}">Warmly,<br>
Alex</p>
${signatureHtml}
</td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = `${greeting}

I have your message, and I'll read it myself. Thank you for getting in touch.

You'll hear from me personally, usually within one working day.

Until then, you'll find other couples' weddings in the Journal.

${JOURNAL_URL}

Warmly,
Alex

${signatureText}
`;

  return { subject: SUBJECT, html, text };
}
