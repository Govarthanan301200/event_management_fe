import { MessageCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Enquiry } from '../hooks/use-enquiry';

type EnquiryActionsProps = { enquiry: Enquiry };

const BUTTON = 'h-12 flex-1 sm:h-10';

/**
 * Spec §16 step 3: Call admin and WhatsApp with the message, in a sticky footer. WhatsApp is the
 * primary action, as it carries the message. With no contact both wait, and say why.
 */
export function EnquiryActions({ enquiry }: EnquiryActionsProps) {
  const { contact, callHref, whatsAppHref } = enquiry;
  return (
    <footer className="flex flex-col gap-2 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
      <p className="text-caption text-muted-foreground">
        {contact ? `To ${contact.label}` : 'No inventory contact is set up yet.'}
      </p>
      <div className="flex gap-2">
        {callHref ? (
          <Button asChild variant="outline" className={BUTTON}>
            <a href={callHref} aria-label={contact ? `Call ${contact.label}` : undefined}>
              <Phone strokeWidth={1.5} aria-hidden="true" />
              Call
            </a>
          </Button>
        ) : (
          <Button variant="outline" className={BUTTON} disabled>
            <Phone strokeWidth={1.5} aria-hidden="true" />
            Call
          </Button>
        )}
        {whatsAppHref ? (
          <Button asChild className={BUTTON}>
            <a
              href={whatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={contact ? `WhatsApp ${contact.label}` : undefined}
            >
              <MessageCircle strokeWidth={1.5} aria-hidden="true" />
              WhatsApp
            </a>
          </Button>
        ) : (
          <Button className={BUTTON} disabled>
            <MessageCircle strokeWidth={1.5} aria-hidden="true" />
            WhatsApp
          </Button>
        )}
      </div>
    </footer>
  );
}
