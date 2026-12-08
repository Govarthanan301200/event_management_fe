type EnquiryPreviewProps = { message: string | null };

/** The exact WhatsApp message, updated as the planner types (spec §16 step 3). */
export function EnquiryPreview({ message }: EnquiryPreviewProps) {
  return (
    <section aria-labelledby="enquiry-message-label" className="flex flex-col gap-2">
      <h3 id="enquiry-message-label" className="text-sm font-medium">
        Message
      </h3>
      <p aria-live="polite" className="rounded-sm bg-muted px-3 py-3 text-body whitespace-pre-line">
        {message ?? (
          <span className="text-muted-foreground">Enter a quantity to see the message.</span>
        )}
      </p>
    </section>
  );
}
