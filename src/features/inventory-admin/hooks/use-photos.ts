import { useMutation } from '@tanstack/react-query';
import { attachPhoto, removePhoto, reorderPhotos, uploadPhoto } from '../api/inventory-admin.api';
import { resizePhoto } from '../lib/photo-file';
import { useItemSaved } from './use-items';

/** Resize in the browser, then the three upload steps, then attach as the item's last photo. */
export function useUploadPhoto(itemId: string) {
  const saved = useItemSaved();
  return useMutation({
    mutationFn: async (file: File) => uploadPhoto(itemId, await resizePhoto(file)),
    onSuccess: saved,
  });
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
