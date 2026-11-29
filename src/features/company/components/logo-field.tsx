import { Upload } from 'lucide-react';
import { useRef, useState, type ChangeEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiError, errorMessage } from '@/lib/api-client';
import { initials } from '@/lib/format';
import type { CompanyProfile } from '../api/company.schema';
import { useRemoveLogo, useRestoreLogo, useUploadLogo } from '../hooks/use-company';
import { checkLogoFile, LOGO_ACCEPT } from '../lib/logo-file';

type LogoFieldProps = { profile: CompanyProfile; online: boolean };

/**
 * The logo clients see on S1. It saves as soon as it uploads; Remove offers Undo for 5 seconds
 * (decision 2026-11-29). With no logo, the tile shows the same gold monogram as S1.
 */
export function LogoField({ profile, online }: LogoFieldProps) {
  const upload = useUploadLogo();
  const remove = useRemoveLogo();
  const restore = useRestoreLogo();
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const busy = upload.isPending || remove.isPending || restore.isPending;

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // choosing the same file again still fires
    if (!file) return;
    const problem = checkLogoFile(file);
    setError(problem);
    if (problem) return;
    upload.mutate(file, {
      onSuccess: () => {
        toast('Logo updated');
      },
      onError: (failure) => {
        setError(uploadErrorMessage(failure));
      },
    });
  };

  const removeLogo = () => {
    const previous = profile.logo?.fileId ?? null;
    setError(null);
    remove.mutate(undefined, {
      onSuccess: () => {
        toast('Logo removed', {
          duration: 5000,
          ...(previous
            ? {
                action: {
                  label: 'Undo',
                  onClick: () => {
                    restore.mutate(previous, {
                      onError: (failure) => {
                        toast.error(
                          errorMessage(failure, "Couldn't bring the logo back. Try again."),
                        );
                      },
                    });
                  },
                },
              }
            : {}),
        });
      },
      onError: (failure) => {
        toast.error(errorMessage(failure, "Couldn't remove the logo. Try again."));
      },
    });
  };

  return (
    <div role="group" aria-labelledby="logo-label" className="flex flex-col gap-3">
      <span id="logo-label" className="text-label">
        Logo
      </span>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-background">
          {profile.logo ? (
            <img
              src={profile.logo.url}
              alt={`${profile.name} logo`}
              className="size-full object-contain p-2"
            />
          ) : (
            <span aria-hidden="true" className="text-headline font-display text-gold">
              {initials(profile.name)}
            </span>
          )}
          {upload.isPending ? (
            <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
              <span className="block h-full animate-upload-sweep w-1/3 bg-gold" />
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <p id="logo-help" className="text-body text-muted-foreground">
            PNG, JPG or WebP, up to 2 MB. A square logo works best.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={input}
              type="file"
              accept={LOGO_ACCEPT}
              aria-label="Logo file"
              tabIndex={-1}
              className="sr-only"
              disabled={!online || busy}
              onChange={pick}
            />
            <Button
              type="button"
              variant="outline"
              disabled={!online || busy}
              aria-describedby={error ? 'logo-help logo-error' : 'logo-help'}
              onClick={() => input.current?.click()}
            >
              <Upload aria-hidden="true" />
              {upload.isPending ? 'Uploading…' : profile.logo ? 'Replace logo' : 'Upload logo'}
            </Button>
            {profile.logo ? (
              <Button type="button" variant="ghost" disabled={!online || busy} onClick={removeLogo}>
                Remove
              </Button>
            ) : null}
          </div>
          {error ? (
            <p id="logo-error" role="alert" className="text-body text-danger">
              ⚠ {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Storage not set up is a 503, which errorMessage would hide behind the generic fallback. */
function uploadErrorMessage(failure: unknown): string {
  if (failure instanceof ApiError && failure.code === 'STORAGE_UNAVAILABLE') {
    return "Logo uploads aren't set up yet. Try again later.";
  }
  return errorMessage(failure, "The logo didn't upload. Try again.");
}
