import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  inventoryItemsOptions,
  inventoryShellOptions,
  type CatalogueFilter,
} from '../api/inventory.api';

export function useInventoryShell() {
  return useQuery(inventoryShellOptions());
}

/** The item grid keeps the last page in view (faded) while a new chip or search loads. */
export function useInventoryItems(filter: CatalogueFilter) {
  return useInfiniteQuery({ ...inventoryItemsOptions(filter), placeholderData: keepPreviousData });
}
