import { CalendarDays, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { VendorSummary } from '../api/vendors.schema';
import { initials, orderedTags, telHref, whatsAppHref } from '../lib/directory';

type VendorCardProps = {
  vendor: VendorSummary;
  /** The category being browsed: its services lead the tags and are marked. */
  categoryId: string | undefined;
  /** The query string of the current view, carried to the profile for its Back link. */
  from: string;
};

const MAX_TAGS = 3;

/**
 * S3 vendor card (spec §9; vendors redesign 2026-12-13): name, contact and city, service tags,
 * "used in N events" (the spec's trust signal) and one-tap Call and WhatsApp.
 */
export function VendorCard({ vendor, categoryId, from }: VendorCardProps) {
  const meta = [vendor.contactPerson, vendor.city].filter(Boolean).join(' · ');
  const used =
    vendor.usedInEvents > 0
      ? `Used in ${vendor.usedInEvents} ${vendor.usedInEvents === 1 ? 'event' : 'events'}`
      : 'Not used yet';
  return (
    <li className="flex flex-col gap-4 rounded-md border border-border bg-card p-4 transition-colors duration-200 hover:border-input sm:p-5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-muted text-label font-bold text-muted-foreground"
        >
          {initials(vendor.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Link
            to={`/vendors/${vendor.id}`}
            state={{ from }}
            title={vendor.name}
            className="truncate text-body font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {vendor.name}
          </Link>
          {meta ? (
            <span className="flex min-w-0 items-center gap-1 text-caption text-muted-foreground">
              {vendor.city ? (
                <MapPin className="size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              ) : null}
              <span className="truncate">{meta}</span>
            </span>
          ) : null}
        </div>
      </div>
      <ServiceTags tags={orderedTags(vendor.services, categoryId)} categoryId={categoryId} />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-border pt-3">
        <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
          <CalendarDays className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
          {used}
        </span>
        <span className="flex w-full gap-2 sm:w-auto">
          <Button asChild variant="outline" className="h-12 flex-1 tabular-nums sm:h-8">
            <a href={telHref(vendor.phone)} aria-label={`Call ${vendor.name}, ${vendor.phone}`}>
              <Phone strokeWidth={1.5} aria-hidden="true" />
              {vendor.phone}
            </a>
          </Button>
          <Button asChild variant="outline" className="h-12 flex-1 sm:h-8 sm:flex-none">
            <a
              href={whatsAppHref(vendor.phone)}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`WhatsApp ${vendor.name} (opens in a new tab)`}
              title="WhatsApp"
            >
              <MessageCircle strokeWidth={1.5} aria-hidden="true" />
              <span className="sm:sr-only">WhatsApp</span>
            </a>
          </Button>
        </span>
      </div>
    </li>
  );
}

type ServiceTagsProps = { tags: VendorSummary['services']; categoryId: string | undefined };

function ServiceTags({ tags, categoryId }: ServiceTagsProps) {
  if (tags.length === 0) return null;
  const shown = tags.slice(0, MAX_TAGS);
  const hidden = tags.slice(MAX_TAGS);
  return (
    <ul aria-label="Services" className="flex flex-wrap gap-1.5">
      {shown.map((tag) => (
        <li
          key={tag.id}
          className={cn(
            'rounded-sm border px-2 py-0.5 text-caption font-medium',
            tag.categoryId === categoryId
              ? 'border-border bg-muted text-foreground'
              : 'border-border text-muted-foreground',
          )}
        >
          {tag.name}
        </li>
      ))}
      {hidden.length > 0 ? (
        <li
          className="rounded-sm border border-border px-2 py-0.5 text-caption font-medium text-muted-foreground"
          title={hidden.map((tag) => tag.name).join(', ')}
        >
          +{hidden.length}
          <span className="sr-only"> more: {hidden.map((tag) => tag.name).join(', ')}</span>
        </li>
      ) : null}
    </ul>
  );
}
