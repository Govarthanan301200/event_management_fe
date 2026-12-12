import { useMutation } from '@tanstack/react-query';
import { attachPhoto, preparePhoto, removePhoto, reorderPhotos } from '../api/inventory-admin.api';
import { resizePhoto } from '../lib/photo-file';
import { useItemSaved } from './use-items';

/**
 * Uploading photos, in two parts so several go faster:
 * - `prepare`: resize in the browser, upload straight to storage, and the server's check. Several
 *   photos can prepare at once.
 * - `attach`: add the checked photo as the item's last, one at a time in the order chosen. The edit
 *   panel shows it at once; the items list refreshes in the background, without holding the next.
 */
export function useUploadPhoto(itemId: string) {
  const saved = useItemSaved();
  const attach = useMutation({
    mutationFn: (fileId: string) => attachPhoto(itemId, fileId),
    onSuccess: (item) => {
      void saved(item);
    },
  });
  return {
    prepare: async (file: File) => preparePhoto(itemId, await resizePhoto(file)),
    attach: attach.mutateAsync,
  };
}

export function useRemovePhoto(itemId: string) {
  const saved = useItemSaved();
  return useMutation({
    mutationFn: (fileId: string) => removePhoto(itemId, fileId),
    onSuccess: saved,
  });
}

/** Undo of a removal: re-attach (it goes last), then put it back where it was. */
export function useRestorePhoto(itemId: string) {
  const saved = useItemSaved();
  return useMutation({
    mutationFn: async ({ fileId, order }: { fileId: string; order: string[] }) => {
      const item = await attachPhoto(itemId, fileId);
      const current = item.photos.map((photo) => photo.fileId);
      const wanted = order.filter((id) => current.includes(id));
      const same = wanted.length === current.length && wanted.every((id, i) => id === current[i]);
      return same ? item : reorderPhotos(itemId, wanted);
    },
    onSuccess: saved,
  });
}

export function useReorderPhotos(itemId: string) {
  const saved = useItemSaved();
  return useMutation({
    mutationFn: (fileIds: string[]) => reorderPhotos(itemId, fileIds),
    onSuccess: saved,
  });
}
