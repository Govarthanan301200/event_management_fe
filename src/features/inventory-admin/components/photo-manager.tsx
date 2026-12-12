import { ImagePlus } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { SortableList } from '@/components/shared/sortable-list';
import { errorMessage } from '@/lib/api-client';
import { moveBy, moveTo } from '@/lib/order';
import type { InventoryItem } from '../api/inventory-admin.schema';
import {
  useRemovePhoto,
  useReorderPhotos,
  useRestorePhoto,
  useUploadPhoto,
} from '../hooks/use-photos';
import { checkPhotoSource, MAX_PHOTOS, PHOTO_ACCEPT, photosThatFit } from '../lib/photo-file';
import { PhotoTile, UploadingTile } from './photo-tile';

type PhotoManagerProps = { item: InventoryItem; online: boolean };
type Pending = { key: string; preview: string };

/**
 * Up to 5 photos (spec §16). Each is resized in the browser, uploaded straight to storage and
 * checked by the server, one at a time so the order is the order chosen. The first is the cover.
 */
export function PhotoManager({ item, online }: PhotoManagerProps) {
  const upload = useUploadPhoto(item.id);
  const remove = useRemovePhoto(item.id);
  const restore = useRestorePhoto(item.id);
  const reorder = useReorderPhotos(item.id);
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const [problem, setProblem] = useState<string | null>(null);
  const previews = useRef(new Set<string>());
  const ids = item.photos.map((photo) => photo.fileId);
  const count = ids.length + pending.length;
  const busy = !online || remove.isPending || restore.isPending || reorder.isPending;

  // Object URLs are a browser resource: release any still held when the panel closes.
  useEffect(() => {
    const held = previews.current;
    return () => {
      for (const url of held) URL.revokeObjectURL(url);
    };
  }, []);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ''; // choosing the same file again still fires
    if (files.length === 0) return;
    const fit = photosThatFit(files.length, count);
    const chosen = files.slice(0, fit.take);
    const refused = chosen.map(checkPhotoSource).find((message) => message !== null) ?? null;
    setProblem(refused ?? fit.note);
    const accepted = chosen.filter((file) => checkPhotoSource(file) === null);
    const queued = accepted.map((file) => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { file, key: preview, preview };
    });
    setPending((current) => [...current, ...queued.map(({ key, preview }) => ({ key, preview }))]);
    // Every photo resizes, uploads and is checked at the same time; they are then attached one
    // by one in the order chosen, so the order (and the cover) is what the admin picked.
    const prepared = queued.map((entry) => upload.prepare(entry.file));
    for (const promise of prepared) void promise.catch(() => undefined); // handled in the loop
    for (const [index, entry] of queued.entries()) {
      try {
        const fileId = await prepared[index];
        if (fileId !== undefined) await upload.attach(fileId);
      } catch (error) {
        setProblem(
          error instanceof Error && !('status' in error)
            ? error.message
            : errorMessage(error, "The photo didn't upload. Try again."),
        );
      }
      URL.revokeObjectURL(entry.preview);
      previews.current.delete(entry.preview);
      setPending((current) => current.filter((p) => p.key !== entry.key));
    }
  };

  const removePhoto = (fileId: string) => {
    const order = [...ids];
    remove.mutate(fileId, {
      onSuccess: () => {
        toast('Photo removed', {
          duration: 5000,
          action: {
            label: 'Undo',
            onClick: () => {
              restore.mutate(
                { fileId, order },
                {
                  onError: (error) => {
                    toast.error(errorMessage(error, "Couldn't bring the photo back. Try again."));
                  },
                },
              );
            },
          },
        });
      },
      onError: (error) => {
        toast.error(errorMessage(error, "Couldn't remove the photo. Try again."));
      },
    });
  };

  return (
    <div role="group" aria-labelledby="photos-label" className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span id="photos-label" className="text-label">
          Photos
        </span>
        <span className="text-caption text-muted-foreground tabular-nums">
          {count} of {MAX_PHOTOS}
        </span>
      </div>
      <SortableList
        ids={ids}
        layout="grid"
        nameOf={(id) => `photo ${String(ids.indexOf(id) + 1)}`}
        onMove={(id, overId) => {
          reorder.mutate(moveTo(ids, id, overId));
        }}
      >
        <ul aria-label="Photos" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {item.photos.map((photo, index) => (
            <PhotoTile
              key={photo.fileId}
              photo={photo}
              itemName={item.name}
              position={index}
              disabled={busy}
              actions={[
                {
                  label: 'Make cover',
                  disabled: busy || index === 0,
                  onSelect: () => {
                    reorder.mutate([photo.fileId, ...ids.filter((id) => id !== photo.fileId)]);
                  },
                },
                {
                  label: 'Move left',
                  disabled: busy || index === 0,
                  onSelect: () => {
                    reorder.mutate(moveBy(ids, photo.fileId, -1));
                  },
                },
                {
                  label: 'Move right',
                  disabled: busy || index === ids.length - 1,
                  onSelect: () => {
                    reorder.mutate(moveBy(ids, photo.fileId, 1));
                  },
                },
                {
                  label: 'Remove',
                  tone: 'danger',
                  disabled: busy,
                  onSelect: () => {
                    removePhoto(photo.fileId);
                  },
                },
              ]}
            />
          ))}
          {pending.map((entry) => (
            <UploadingTile key={entry.key} preview={entry.preview} />
          ))}
          {count < MAX_PHOTOS ? (
            <li className="aspect-square">
              <button
                type="button"
                disabled={!online}
                aria-describedby="photos-help"
                onClick={() => input.current?.click()}
                className="flex size-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-input text-label text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
              >
                <ImagePlus className="size-5" strokeWidth={1.5} aria-hidden="true" />
                Add photo
              </button>
            </li>
          ) : null}
        </ul>
      </SortableList>
      <input
        ref={input}
        type="file"
        accept={PHOTO_ACCEPT}
        multiple
        aria-label="Photo files"
        tabIndex={-1}
        className="sr-only"
        disabled={!online}
        onChange={(event) => void pick(event)}
      />
      <p id="photos-help" className="text-caption text-muted-foreground">
        Up to 5 photos. The first is the cover. Large photos are made smaller before upload.
      </p>
      {problem ? (
        <p role="alert" className="text-label text-danger">
          ⚠ {problem}
        </p>
      ) : null}
    </div>
  );
}
