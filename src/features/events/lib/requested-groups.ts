import type { EventDetail } from '../api/events.schema';

export type RequestedService = EventDetail['requestedServices'][number];

export type RequestedGroup = {
  categoryName: string;
  services: RequestedService[];
  plannedCount: number;
};

/**
 * S6 "Requested by client" grouped by category, like the client form (user request 2026-11-29).
 * The API already returns catalogue order (category, then service), so groups keep the order in
 * which their first service arrives. Category names are unique per company (Module 2).
 */
export function groupRequestedServices(requests: RequestedService[]): RequestedGroup[] {
  const groups = new Map<string, RequestedGroup>();
  for (const request of requests) {
    let group = groups.get(request.categoryName);
    if (!group) {
      group = { categoryName: request.categoryName, services: [], plannedCount: 0 };
      groups.set(request.categoryName, group);
    }
    group.services.push(request);
    if (request.planned) group.plannedCount += 1;
  }
  return [...groups.values()];
}

/** Open while anything in it is still to plan; a fully planned category starts closed. */
export function startsOpen(group: RequestedGroup): boolean {
  return group.plannedCount < group.services.length;
}
