import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { errorMessage } from '@/lib/api-client';

type ConfirmDeleteDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  /** "Item deleted" */
  doneMessage: string;
  run: () => Promise<unknown>;
  onClose: () => void;
  onDeleted?: () => void;
};

/** Destructive, so confirmed first (design system), like DeleteTaskDialog. */
export function ConfirmDeleteDialog({
  title,
  description,
  confirmLabel,
  doneMessage,
  run,
  onClose,
  onDeleted,
}: ConfirmDeleteDialogProps) {
  const remove = useMutation({ mutationFn: run });
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {remove.isError ? (
          <p role="alert" className="text-label text-danger">
            ⚠ {errorMessage(remove.error, "Couldn't delete it. Try again.")}
          </p>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel>Keep it</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => {
              remove.mutate(undefined, {
                onSuccess: () => {
                  onClose();
                  onDeleted?.();
                  toast.success(doneMessage);
                },
              });
            }}
          >
            {remove.isPending ? 'Deleting…' : confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
