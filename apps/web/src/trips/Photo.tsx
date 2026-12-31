import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { texts } from "../texts";
import { preparePhoto, type PreparedPhoto } from "./preparePhoto";

function Picture({ blob, alt }: { blob: Blob; alt: string }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => {
      URL.revokeObjectURL(next);
    };
  }, [blob]);
  return url && <img src={url} alt={alt} className="w-full rounded-xl" />;
}

/** A photo kept in this phone, if there is one. */
export function SavedPhoto({
  id,
  alt,
}: {
  id: string | undefined;
  alt: string;
}) {
  const file = useLiveQuery(
    () => (id ? db.photo_files.get(id) : undefined),
    [id],
  );
  if (!file) return null;
  return (
    <div className="mb-4">
      <Picture blob={file.blob} alt={alt} />
    </div>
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
  const input = useRef<HTMLInputElement>(null);
  const [failed, setFailed] = useState(false);
  const hasPhoto = photo ? true : photo === undefined && Boolean(savedId);

  async function pick(file: File) {
    setFailed(false);
    onPreparing(true);
    try {
      onChange(await preparePhoto(file));
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
    onPreparing(false);
  }

  return (
    <div role="group" aria-labelledby="photo-label">
      <p id="photo-label" className="mb-1 font-bold">
        {texts.catches.photo}
      </p>
      {photo && <Picture blob={photo.blob} alt={photo.name} />}
      {photo === undefined && (
        <SavedPhoto id={savedId} alt={texts.catches.photo} />
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-labelledby="photo-label"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Empty it, so picking the same photo again counts as a change.
          event.target.value = "";
          if (file) void pick(file);
        }}
      />
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={preparing}
          className="btn-outline grow"
          onClick={() => input.current?.click()}
        >
          {preparing
            ? texts.catches.preparingPhoto
            : hasPhoto
              ? texts.catches.changePhoto
              : texts.catches.addPhoto}
        </button>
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
