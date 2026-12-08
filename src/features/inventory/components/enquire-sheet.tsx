import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useMediaQuery } from '@/hooks/use-media-query';
import { cn } from '@/lib/utils';
import type { InventoryItem, InventoryShell } from '../api/inventory.schema';
import { useEnquiry } from '../hooks/use-enquiry';
import { EnquireFields } from './enquire-fields';
import { EnquiryActions } from './enquiry-actions';
import { EnquiryPreview } from './enquiry-preview';
import { ItemSummary } from './item-summary';

type EnquireSheetProps = { item: InventoryItem; shell: InventoryShell; onClose: () => void };

/**
 * Spec §16 S15 Enquire: a right-side panel like S8 from 640px, a bottom sheet in thumb reach on
 * phones. The footer keeps Call and WhatsApp in view while the fields scroll. Mount with a `key`.
 */
export function EnquireSheet({ item, shell, onClose }: EnquireSheetProps) {
  const wide = useMediaQuery('(min-width: 640px)');
  const enquiry = useEnquiry(item, shell);
  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side={wide ? 'right' : 'bottom'}
        className={cn(
          'w-full gap-0 p-0 shadow-overlay',
          // Below 640px: a bottom sheet that leaves the top of the page in view.
          wide ? 'rounded-l-lg sm:max-w-drawer' : 'max-h-[92dvh] rounded-t-lg',
        )}
      >
        <SheetHeader className="border-b border-border px-4 py-4 pr-12 sm:px-6 sm:py-5">
          <SheetTitle className="truncate text-title-serif" title={item.name}>
            {item.name}
          </SheetTitle>
          <SheetDescription>
            Ask the inventory team whether it&apos;s free for your date. They reply by phone or
            WhatsApp.
          </SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-5 sm:px-6">
          <ItemSummary item={item} />
          <EnquireFields item={item} enquiry={enquiry} contacts={shell.contacts} />
          <EnquiryPreview message={enquiry.message} />
        </div>
        <EnquiryActions enquiry={enquiry} />
      </SheetContent>
    </Sheet>
  );
}
