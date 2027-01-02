import type { Metadata } from 'next'
import Image from 'next/image'
import Button from '@/components/ui/Button'

// Pagina da mandare alle coppie fotografate. Senza menu né piè di pagina, e
// fuori dai motori di ricerca. Regole di Google: nessun premio, nessuna domanda
// "sei contento?" prima del link, nessun suggerimento su cosa scrivere.
const GOOGLE_REVIEW_URL = 'https://g.page/r/CXXVynBvmzz3EBM/review'

export const metadata: Metadata = {
  title: { absolute: 'Leave a review — Alex Cinisi Photography' },
  description: 'For the couples I have photographed.',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
}

export default function ReviewPage() {
  return (
    <main className="review">
      <div className="review-photo">
        <Image
          src="https://cdn.sanity.io/images/th9rzv5a/production/bc093bc55af7c9c07a2a72aec313a8cd20bd0895-1080x1620.jpg?auto=format&q=85"
          alt="Lucy and Marcello about to kiss on the shore at Terrasini, Sicily, fabric roses at her neck and arm, her hand on his shoulder"
          width={1080}
          height={1620}
          sizes="(max-width: 900px) 100vw, max(50vw, 67vh)"
          priority
        />
      </div>
      <div className="review-text">
        <div className="f-label">After the day</div>
        <h1 className="h2-lg">Thank you for<br /><em>letting me be there.</em></h1>
        <p>
          If you have a few minutes, would you write about your experience on Google?
          Couples planning from abroad often read these before they get in touch.
        </p>
        <p>Say it in your own words, in the language you prefer.</p>
        <Button href={GOOGLE_REVIEW_URL}>Write a review on Google</Button>
        <p className="review-note">Google asks you to sign in. Any Google Account works, even without Gmail.</p>
        <p className="review-sign">Alex</p>
      </div>
    </main>
  )
}
