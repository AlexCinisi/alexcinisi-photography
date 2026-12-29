'use client'

import { usePathname } from 'next/navigation'

// Lo Studio di Sanity gira nella stessa origine del sito, con la sessione di chi
// pubblica: lì niente banner, misurazione né script di terzi. Sta nel layout generale,
// e non in quello di (site), perché il consenso deve restare acceso da una pagina
// all'altra: rimontato, ripartirebbe da "negato".
export default function OutsideStudio({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return pathname === '/studio' || pathname?.startsWith('/studio/') ? null : <>{children}</>
}
