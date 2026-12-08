import type { EventStatus, EventSummary } from '../api/events.schema';

/** Statuses that are still being planned (decision 2026-11-25: Completed and Cancelled are closed). */
const OPEN: ReadonlySet<EventStatus> = new Set(['created', 'requested', 'planning']);

/**
 * The events an inventory enquiry can be for (decision 2026-11-29): open ones, soonest first by
 * first function date; events with no functions yet come last, newest first (the S5 order).
 */
export function openEventsSoonestFirst(events: readonly EventSummary[]): EventSummary[] {
  const open = events.filter((event) => OPEN.has(event.status));
  const dated = open
    .filter((event) => event.firstFunctionDate !== null)
    .sort((a, b) => (a.firstFunctionDate ?? '').localeCompare(b.firstFunctionDate ?? ''));
  const undated = open
    .filter((event) => event.firstFunctionDate === null)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return [...dated, ...undated];
}
