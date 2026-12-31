import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { db } from "../db";
import { texts } from "../texts";
import { preparePhoto, type PreparedPhoto } from "./preparePhoto";

function Picture({
  blob,
  alt,
  className = "",
}: {
  blob: Blob;
  alt: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => {
      URL.revokeObjectURL(next);
    };
  }, [blob]);
  return (
    url && (
      <img src={url} alt={alt} className={`w-full rounded-xl ${className}`} />
    )
  );
}

/** A photo kept in this phone, if there is one. */
export function SavedPhoto({
  id,
  alt,
  className,
}: {
  id: string | undefined;
  alt: string;
  className?: string;
}) {
  const file = useLiveQuery(
    () => (id ? db.photo_files.get(id) : undefined),
    [id],
  );
  return (
    file && (
      <Picture blob={file.blob} alt={alt} {...(className && { className })} />
    )
  );
}

/** Picks, changes or removes the photo. Nothing is kept until the form is saved. */
export function PhotoField({
  savedId,
  photo,
  preparing,
  onPreparing,
  onChange,
}: {
  savedId: string | undefined;
  photo: PreparedPhoto | null | undefined;
  preparing: boolean;
  onPreparing: (preparing: boolean) => void;
  onChange: (photo: PreparedPhoto | null) => void;
}) {
  const hasPhoto = photo ? true : photo === undefined && Boolean(savedId);

  return (
    <div role="group" aria-labelledby="photo-label">
      <p id="photo-label" className="mb-1 font-bold">
        {texts.catches.photo}
      </p>
      {photo && <Picture blob={photo.blob} alt={photo.name} />}
      {photo === undefined && (
        <SavedPhoto id={savedId} alt={texts.catches.photo} />
      )}
      <div className="mt-2">
        <PhotoPicker
          label={hasPhoto ? texts.catches.changePhoto : texts.catches.addPhoto}
          preparing={preparing}
          onPreparing={onPreparing}
          onPick={onChange}
        >
          {hasPhoto && !preparing && (
            <button
              type="button"
              className="btn-plain"
              onClick={() => {
                onChange(null);
              }}
            >
              {texts.catches.removePhoto}
            </button>
          )}
        </PhotoPicker>
      </div>
    </div>
  );
}

/** Asks the phone for a photo, and hands it over ready to keep. */
export function PhotoPicker({
  label,
  preparing,
  onPreparing,
  onPick,
  children,
}: {
  label: string;
  preparing: boolean;
  onPreparing: (preparing: boolean) => void;
  onPick: (photo: PreparedPhoto) => void | Promise<void>;
  /** Other buttons, beside this one. */
  children?: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);

  async function pick(file: File) {
    setFailed(false);
    onPreparing(true);
    try {
      await onPick(await preparePhoto(file));
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    onPreparing(false);
  }

  return (
    <div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={label}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Empty it, so picking the same photo again counts as a change.
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={preparing}
          className="btn-outline grow"
          onClick={() => input.current?.click()}
        >
          {preparing ? texts.catches.preparingPhoto : label}
        </button>
        {children}
      </div>
      <p className="mt-2 text-base">{texts.catches.photoHint}</p>
      {failed && (
        <p role="alert" className="mt-2 rounded-xl border-2 border-float p-4">
          {texts.catches.photoFailed}
        </p>
      )}
    </div>
  );
}
