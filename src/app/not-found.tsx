import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="s-white pad">
      <div className="max" style={{ textAlign: 'center' }}>
        <div className="f-label" style={{ justifyContent: 'center' }}>Page not found</div>
        <h1 className="h2-lg">This Page Has<br /><em>Moved or Never Existed</em></h1>
        <p>
          <Link href="/journal" className="btn-text">Real weddings</Link>
          {' · '}
          <Link href="/locations" className="btn-text">Venue guides</Link>
          {' · '}
          <Link href="/getting-married-in-sicily" className="btn-text">Getting married in Sicily</Link>
        </p>
        <p>
          <Link href="/contact" className="btn-fill">Tell Me About Your Wedding</Link>
        </p>
      </div>
    </section>
  );
}
