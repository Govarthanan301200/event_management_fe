import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/api-client';
import { optionalPhoneField, phoneField } from '@/lib/phone';
import type { AdminContact, ContactInput } from '../api/inventory-admin.schema';

const contactForm = z.object({
  label: z.string().trim().min(1, 'Enter a label').max(60, 'Keep the label under 60 characters'),
  phone: phoneField,
  whatsappNumber: optionalPhoneField,
});
type ContactForm = z.infer<typeof contactForm>;

type ContactDialogProps = {
  contact: AdminContact | null;
  onClose: () => void;
  onSubmit: (input: ContactInput) => Promise<unknown>;
};

/** Add or edit an admin contact (spec §16: who Enquire calls or messages). */
export function ContactDialog({ contact, onClose, onSubmit }: ContactDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{contact ? 'Edit contact' : 'Add contact'}</DialogTitle>
          <DialogDescription>
            Planners call or message this number when they enquire.
          </DialogDescription>
        </DialogHeader>
        <ContactFields contact={contact} onClose={onClose} onSubmit={onSubmit} />
      </DialogContent>
    </Dialog>
  );
}

function ContactFields({ contact, onClose, onSubmit }: ContactDialogProps) {
  const form = useForm<ContactForm>({
    resolver: zodResolver(contactForm),
    defaultValues: {
      label: contact?.label ?? '',
      phone: contact?.phone ?? '',
      whatsappNumber: contact?.whatsappNumber ?? '',
    },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      onClose();
    } catch (error) {
      form.setError('root', {
        message: errorMessage(error, "Couldn't save the contact. Try again."),
      });
    }
  });

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <Field data-invalid={errors.label ? true : undefined}>
        <FieldLabel htmlFor="contact-label">Label</FieldLabel>
        <Input
          id="contact-label"
          placeholder="Chennai desk"
          aria-invalid={errors.label ? true : undefined}
          aria-describedby={errors.label ? 'contact-label-error' : undefined}
          {...form.register('label')}
        />
        {errors.label ? (
          <FieldError id="contact-label-error">{errors.label.message}</FieldError>
        ) : null}
      </Field>
      <Field data-invalid={errors.phone ? true : undefined}>
        <FieldLabel htmlFor="contact-phone">Phone</FieldLabel>
        <Input
          id="contact-phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
          {...form.register('phone')}
        />
        {errors.phone ? (
          <FieldError id="contact-phone-error">{errors.phone.message}</FieldError>
        ) : null}
      </Field>
      <Field data-invalid={errors.whatsappNumber ? true : undefined}>
        <FieldLabel htmlFor="contact-whatsapp">WhatsApp number (optional)</FieldLabel>
        <Input
          id="contact-whatsapp"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          aria-invalid={errors.whatsappNumber ? true : undefined}
          aria-describedby={
            errors.whatsappNumber
              ? 'contact-whatsapp-help contact-whatsapp-error'
              : 'contact-whatsapp-help'
          }
          {...form.register('whatsappNumber')}
        />
        <FieldDescription id="contact-whatsapp-help">
          Leave it empty to use the phone number.
        </FieldDescription>
        {errors.whatsappNumber ? (
          <FieldError id="contact-whatsapp-error">{errors.whatsappNumber.message}</FieldError>
        ) : null}
      </Field>
      {errors.root ? (
        <p role="alert" className="text-label text-danger">
          ⚠ {errors.root.message}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : contact ? 'Save contact' : 'Add contact'}
        </Button>
      </DialogFooter>
    </form>
  );
}
