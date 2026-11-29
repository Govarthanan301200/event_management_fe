import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ClientFormHeader } from '@/features/client-form';
import { useOnline } from '@/hooks/use-online';
import { useCompanyProfile } from '../hooks/use-company';
import { CompanyNameForm } from './company-name-form';
import { LogoField } from './logo-field';

/**
 * Spec §3 Company profile, its own sidebar item above Sign out (user, 2026-11-29): the name and logo
 * clients see on the form link (S1). Open forms show changes on their next load.
 */
export function CompanyProfilePage() {
  const query = useCompanyProfile();
  const online = useOnline();

  if (query.isPending) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading company profile"
        className="flex max-w-2xl flex-col gap-4"
      >
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 py-8">
        <p className="text-body text-danger">⚠ Couldn&apos;t load your company profile.</p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const profile = query.data;
  return (
    <section aria-labelledby="company-profile-heading" className="flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h1 id="company-profile-heading" className="text-headline">
          Company profile
        </h1>
        <p className="text-body text-muted-foreground">
          This is how clients see you on your form link.
        </p>
      </header>

      {online ? null : (
        <p role="status" className="rounded-md bg-muted px-4 py-2 text-body text-muted-foreground">
          You&apos;re offline. Reconnect to change your profile.
        </p>
      )}

      <div className="flex flex-col gap-6 rounded-md border border-border bg-card p-6">
        <CompanyNameForm name={profile.name} online={online} />
        <Separator />
        <LogoField profile={profile} online={online} />
      </div>

      <figure className="flex flex-col gap-3">
        <figcaption className="text-overline text-muted-foreground">Client form preview</figcaption>
        {/* The real S1 header, so the preview can't drift from the form. Hidden from assistive
            tech: it repeats the name and logo above, and holds S1's own h1. */}
        <div
          aria-hidden="true"
          className="rounded-md border border-border bg-background px-6 pb-6 [&_header]:pt-6"
        >
          <ClientFormHeader
            company={{ name: profile.name, logoUrl: profile.logo?.url ?? null }}
            title="Plan your wedding"
          />
        </div>
      </figure>
    </section>
  );
}
