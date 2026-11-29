import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { errorMessage } from '@/lib/api-client';
import { useRenameCompany } from '../hooks/use-company';

/** Same bounds as the server (Backend companies.schema.ts). */
const schema = z.object({
  name: z.string().trim().min(1, 'Enter your company name').max(120, 'Keep it to 120 characters'),
});

type CompanyNameFormProps = { name: string; online: boolean };

/** The company name on S1. Save name is the page's one primary action, live only once it changes. */
export function CompanyNameForm({ name, online }: CompanyNameFormProps) {
  const rename = useRenameCompany();
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name },
  });
  const typed = useWatch({ control: form.control, name: 'name' });
  const changed = typed.trim() !== name;
  const error = form.formState.errors.name;

  const submit = form.handleSubmit(async (values) => {
    try {
      const saved = await rename.mutateAsync(values.name);
      // setValue, never reset(): the input stays mounted (React Compiler + RHF note).
      form.setValue('name', saved.name);
      toast('Saved');
    } catch (failure) {
      form.setError('name', {
        message: errorMessage(failure, "Couldn't save the name. Try again."),
      });
    }
  });

  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor="company-name">Company name</FieldLabel>
        <Input
          id="company-name"
          autoComplete="organization"
          maxLength={140}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'company-name-error' : undefined}
          {...form.register('name')}
        />
        {error ? <FieldError id="company-name-error">{error.message}</FieldError> : null}
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!online || !changed || form.formState.isSubmitting}>
          {form.formState.isSubmitting ? 'Saving…' : 'Save name'}
        </Button>
      </div>
    </form>
  );
}
