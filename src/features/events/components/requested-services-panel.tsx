import { ChevronDown } from 'lucide-react';
import { useId } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { cn } from '@/lib/utils';
import type { EventDetail } from '../api/events.schema';
import {
  groupRequestedServices,
  startsOpen,
  type RequestedGroup,
  type RequestedService,
} from '../lib/requested-groups';

type RequestedServicesPanelProps = { event: EventDetail };

/**
 * S6 "Requested by client" (spec §7, §10), grouped into collapsible categories like the client
 * form (user request 2026-11-29). Planned once the event has a line for the service; otherwise
 * "Add to plan" opens the S8 drawer with the service chosen (spec §11 design ideas).
 */
export function RequestedServicesPanel({ event }: RequestedServicesPanelProps) {
  const requests = event.requestedServices;
  return (
    <section aria-labelledby="requested-heading" className="flex flex-col gap-4">
      <h2 id="requested-heading" className="text-heading">
        Requested by client {requests.length > 0 ? `(${requests.length})` : ''}
      </h2>
      {requests.length === 0 ? (
        <p className="text-body text-muted-foreground">
          Nothing yet. Send {event.clientName} the form link; the services they tick will appear
          here with their notes.
        </p>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-md border border-border bg-card">
          {groupRequestedServices(requests).map((group) => (
            <RequestedCategory key={group.categoryName} eventId={event.id} group={group} />
          ))}
        </div>
      )}
    </section>
  );
}

type RequestedCategoryProps = { eventId: string; group: RequestedGroup };

/** One category band (design system: S7 bands, `overline` on `surface-sunken`). */
function RequestedCategory({ eventId, group }: RequestedCategoryProps) {
  const headingId = useId();
  const total = group.services.length;
  const allPlanned = group.plannedCount === total;
  return (
    <Collapsible defaultOpen={startsOpen(group)} asChild>
      <section aria-labelledby={headingId}>
        <h3 id={headingId}>
          <CollapsibleTrigger className="group flex min-h-12 w-full items-center justify-between gap-3 bg-muted px-4 py-2 text-left transition-colors duration-120 hover:bg-accent">
            <span className="text-overline text-muted-foreground">{group.categoryName}</span>
            <span className="flex shrink-0 items-center gap-2 text-label">
              <span className={cn(allPlanned ? 'text-success' : 'text-muted-foreground')}>
                {allPlanned ? '✓ ' : ''}
                {group.plannedCount} of {total} planned
              </span>
              <ChevronDown
                aria-hidden="true"
                strokeWidth={1.5}
                className="size-5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
              />
            </span>
          </CollapsibleTrigger>
        </h3>
        <CollapsibleContent>
          <ul className="divide-y divide-border border-t border-border">
            {group.services.map((request) => (
              <RequestedRow key={request.serviceId} eventId={eventId} request={request} />
            ))}
          </ul>
        </CollapsibleContent>
      </section>
    </Collapsible>
  );
}

type RequestedRowProps = { eventId: string; request: RequestedService };

function RequestedRow({ eventId, request }: RequestedRowProps) {
  return (
    <li className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-body font-semibold">{request.serviceName}</span>
        {request.clientNote ? (
          <q className="text-body text-muted-foreground">{request.clientNote}</q>
        ) : null}
      </div>
      {request.planned ? (
        <span className="shrink-0 text-label text-success">✓ Planned</span>
      ) : (
        <span className="flex shrink-0 items-center gap-2">
          <span className="text-label text-muted-foreground">○ Not planned</span>
          <Button asChild variant="outline" size="sm">
            <Link
              to={`/events/${eventId}/plan?add=${request.serviceId}`}
              aria-label={`Add ${request.serviceName} to plan`}
            >
              Add to plan
            </Link>
          </Button>
        </span>
      )}
    </li>
  );
}
