'use client'

import { usePathname } from 'next/navigation'

export function isStudioPath(pathname: string | null): boolean {
  return pathname === '/studio' || !!pathname?.startsWith('/studio/')
}

// Lo Studio di Sanity gira nella stessa origine del sito, con la sessione di chi
// pubblica: lì niente banner, misurazione né script di terzi.
export default function OutsideStudio({ children }: { children: React.ReactNode }) {
  return isStudioPath(usePathname()) ? null : <>{children}</>
}
