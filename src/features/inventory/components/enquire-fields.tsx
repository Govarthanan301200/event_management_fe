import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { InventoryContact, InventoryItem } from '../api/inventory.schema';
import type { Enquiry } from '../hooks/use-enquiry';
import { UNIT_PLURALS } from '../lib/enquiry';
import { EventFields } from './event-fields';
import { SELECT_TRIGGER } from './field-classes';

type EnquireFieldsProps = {
  item: InventoryItem;
  enquiry: Enquiry;
  contacts: readonly InventoryContact[];
};

/**
 * Spec §16 step 2: quantity, then an optional event and function that fill the date and venue,
 * both still editable (decision 2026-11-29). A contact picker only when there are several.
 */
export function EnquireFields({ item, enquiry, contacts }: EnquireFieldsProps) {
  const { state, dispatch, resolved } = enquiry;
  const quantityInvalid = enquiry.quantity === null;
  const prefilled = resolved.fn !== null;
  return (
    <FieldGroup className="gap-5">
      <Field data-invalid={quantityInvalid ? true : undefined}>
        <FieldLabel htmlFor="enquire-quantity">Quantity</FieldLabel>
        <div className="relative">
          <Input
            id="enquire-quantity"
            inputMode="numeric"
            autoComplete="off"
            value={state.quantity}
            aria-invalid={quantityInvalid || undefined}
            aria-describedby={quantityInvalid ? 'enquire-quantity-error' : undefined}
            className="h-12 pr-24 tabular-nums sm:h-10"
            onChange={(event) => {
              dispatch({ type: 'quantity', value: event.target.value });
            }}
          />
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-body text-muted-foreground">
            {UNIT_PLURALS[item.unit]}
          </span>
        </div>
        {quantityInvalid ? (
          <FieldError id="enquire-quantity-error">Enter a whole number, 1 or more.</FieldError>
        ) : null}
      </Field>

      <EventFields enquiry={enquiry} />

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="enquire-date">Date</FieldLabel>
          <Input
            id="enquire-date"
            type="date"
            value={resolved.date}
            aria-describedby={prefilled ? 'enquire-prefill-note' : undefined}
            className="h-12 sm:h-10"
            onChange={(event) => {
              dispatch({ type: 'date', value: event.target.value });
            }}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="enquire-venue">Venue</FieldLabel>
          <Input
            id="enquire-venue"
            value={resolved.venue}
            maxLength={200}
            autoComplete="off"
            aria-describedby={prefilled ? 'enquire-prefill-note' : undefined}
            className="h-12 sm:h-10"
            onChange={(event) => {
              dispatch({ type: 'venue', value: event.target.value });
            }}
          />
        </Field>
      </div>
      {prefilled ? (
        <FieldDescription id="enquire-prefill-note" className="-mt-3">
          Filled from {resolved.fn?.name}. Change them if you need to.
        </FieldDescription>
      ) : null}

      {contacts.length > 1 ? (
        <Field>
          <FieldLabel htmlFor="enquire-contact">Contact</FieldLabel>
          <Select
            value={enquiry.contact?.id ?? ''}
            onValueChange={(contactId) => {
              dispatch({ type: 'contact', contactId });
            }}
          >
            <SelectTrigger id="enquire-contact" className={SELECT_TRIGGER}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper">
              {contacts.map((contact) => (
                <SelectItem key={contact.id} value={contact.id}>
                  {contact.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ) : null}
    </FieldGroup>
  );
}
