import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import type { EventFunction, EventSummary } from '@/features/events';
import { formatDay } from '@/lib/format';
import type { Enquiry } from '../hooks/use-enquiry';
import { SELECT_TRIGGER } from './field-classes';

type EventFieldsProps = { enquiry: Enquiry };

/** Radix Select can't hold an empty value, so "No event" has its own. */
const NO_EVENT = 'none';

const eventLabel = (event: EventSummary) =>
  `${event.name} · ${event.firstFunctionDate ? formatDay(event.firstFunctionDate) : 'no functions yet'}`;
const functionLabel = (fn: EventFunction) => `${fn.name} · ${formatDay(fn.date)}`;

/** The optional event (open events, soonest first) and its function (decision 2026-11-29). */
export function EventFields({ enquiry }: EventFieldsProps) {
  const { state, dispatch, events } = enquiry;
  const openEvents = events.data ?? [];

  let note: string | null = null;
  if (events.isError) note = "Couldn't load your events. You can still type a date and venue.";
  else if (events.isSuccess && openEvents.length === 0) {
    note = 'No upcoming events. Type a date and venue instead.';
  }

  return (
    <>
      <Field>
        <FieldLabel htmlFor="enquire-event">Event (optional)</FieldLabel>
        <Select
          value={state.eventId ?? NO_EVENT}
          disabled={!events.isSuccess || openEvents.length === 0}
          onValueChange={(value) => {
            dispatch({ type: 'event', eventId: value === NO_EVENT ? null : value });
          }}
        >
          <SelectTrigger
            id="enquire-event"
            aria-describedby={note ? 'enquire-event-note' : undefined}
            className={SELECT_TRIGGER}
          >
            <SelectValue placeholder={events.isPending ? 'Loading your events…' : 'No event'} />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value={NO_EVENT}>No event</SelectItem>
            {openEvents.map((event) => (
              <SelectItem key={event.id} value={event.id}>
                {eventLabel(event)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {note ? <FieldDescription id="enquire-event-note">{note}</FieldDescription> : null}
      </Field>
      {state.eventId === null ? null : <FunctionField enquiry={enquiry} />}
    </>
  );
}

function FunctionField({ enquiry }: EventFieldsProps) {
  const { event, functions, resolved, state, dispatch } = enquiry;
  if (event.isPending)
    return <Skeleton aria-label="Loading the functions" className="h-14 w-full" />;
  if (event.isError || functions === undefined) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3">
        <p className="text-body text-danger">⚠ Couldn&apos;t load this event&apos;s functions.</p>
        <Button variant="outline" size="sm" onClick={() => void event.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (functions.length === 0) {
    return (
      <p className="text-body text-muted-foreground">
        This event has no functions yet. Type a date and venue.
      </p>
    );
  }
  if (functions.length === 1 && resolved.fn) {
    return (
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">Function</p>
        <p className="text-body">{functionLabel(resolved.fn)}</p>
      </div>
    );
  }
  return (
    <Field>
      <FieldLabel htmlFor="enquire-function">Function</FieldLabel>
      <Select
        value={state.functionId ?? ''}
        onValueChange={(functionId) => {
          dispatch({ type: 'function', functionId });
        }}
      >
        <SelectTrigger id="enquire-function" className={SELECT_TRIGGER}>
          <SelectValue placeholder="Choose a function" />
        </SelectTrigger>
        <SelectContent position="popper">
          {functions.map((fn) => (
            <SelectItem key={fn.id} value={fn.id}>
              {functionLabel(fn)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>Its date and venue fill in below.</FieldDescription>
    </Field>
  );
}
