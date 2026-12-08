import { Eye, EyeOff } from 'lucide-react';
import { Tag } from '@/components/shared/tag';
import type { InventoryItem } from '../api/inventory-admin.schema';
import { visibilityLabel } from '../lib/item-labels';

type VisibilityTagProps = { visibility: InventoryItem['plannerVisibility'] };

/** What planners see: an icon and a word, never colour alone. */
export function VisibilityTag({ visibility }: VisibilityTagProps) {
  const shown = visibility === 'shown';
  const Icon = shown ? Eye : EyeOff;
  return (
    <Tag tone={shown ? 'success' : 'neutral'} className="gap-1">
      <Icon className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
      {visibilityLabel(visibility)}
    </Tag>
  );
}
