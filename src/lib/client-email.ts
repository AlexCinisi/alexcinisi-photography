import { escapeHtml } from '@/lib/escape-html';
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

export function clientEmail({ name, partnerName }: { name: string; partnerName: string }) {
  const greeting = greetingFor(name, partnerName);

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>${SUBJECT}</title></head>
<body style="margin:0;padding:0;background:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff;"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td align="left" style="padding:0 0 24px;border-bottom:1px solid #dedbd6;font-family:'Red Hat Display','Helvetica Neue',Helvetica,Arial,sans-serif;font-weight:400;font-size:12px;line-height:1;letter-spacing:.32em;text-transform:uppercase;color:#1e1d1b;">Alex Cinisi Photography</td></tr>
<tr><td align="left" style="padding:32px 0 12px;border-bottom:1px solid #dedbd6;font-family:Jost,'Helvetica Neue',Helvetica,Arial,sans-serif;font-weight:300;font-size:16px;line-height:1.8;color:#3a3835;word-break:break-word;overflow-wrap:anywhere;">
<p style="${paragraph}">${escapeHtml(greeting)}</p>
<p style="${paragraph}">I have your message, and I'll read it myself. Thank you for getting in touch.</p>
<p style="${paragraph}">You'll hear from me personally, usually within one working day.</p>
<p style="${paragraph}">Until then, you'll find other couples' weddings <a href="${JOURNAL_URL}" style="${link}">in the Journal</a>.</p>
<p style="${paragraph}">Warmly,<br>
Alex</p>
<p style="margin:8px 0 20px;font-size:14px;line-height:1.7;">Wedding photographer, Sicily<br>
<a href="${SITE_URL}" style="${link}">alexcinisiphotography.com</a></p>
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

Wedding photographer, Sicily
${SITE_URL}
`;

  return { subject: SUBJECT, html, text };
}
