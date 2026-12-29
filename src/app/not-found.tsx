import type { Metadata } from 'next';
import SiteShell from '@/components/layout/SiteShell';
import PageNotFound from '@/components/sections/PageNotFound';

// Next aggiunge da sé il noindex. Il titolo proprio serve a riconoscere le 404 in Analytics.
export const metadata: Metadata = {
  title: 'Page Not Found',
  description: 'This page is not here. Start again from the home page, the wedding venues or the stories from Sicily.',
};

export default function NotFound() {
  return (
    <SiteShell>
      <PageNotFound />
    </SiteShell>
  );
}
