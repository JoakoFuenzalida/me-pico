import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cloud } from "../account/cloud";
import { db } from "../db";
import { downloadPhoto } from "../sync/photos";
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

/** The photo, from this phone or from the cloud, if there is one. */
export function SavedPhoto({
  id,
  alt,
  className,
}: {
  id: string | undefined;
  alt: string;
  className?: string;
}) {
  const saved = useLiveQuery(
    async () =>
      id && {
        id,
        file: await db.photo_files.get(id),
        row: await db.photos.get(id),
      },
    [id],
  );
  if (!saved || !saved.row) return null;
  if (saved.file)
    return (
      <Picture
        blob={saved.file.blob}
        alt={alt}
        {...(className && { className })}
      />
    );
  if (saved.row.uploaded_at) return <CloudPhoto key={saved.id} id={saved.id} />;
  return <NoPicture>{texts.catches.photoElsewhere}</NoPicture>;
}

/** Brings it from the cloud. Once kept in this phone, `SavedPhoto` shows it. */
function CloudPhoto({ id }: { id: string }) {
  const [failed, setFailed] = useState(!cloud);

  useEffect(() => {
    if (!cloud) return;
    const source = cloud;
    let isCurrent = true;
    const bring = async () => {
      setFailed(false);
      const arrived = await downloadPhoto(db, source, id).catch(() => false);
      if (isCurrent) setFailed(!arrived);
    };
    void bring();
    const retry = () => void bring();
    window.addEventListener("online", retry);
    return () => {
      isCurrent = false;
      window.removeEventListener("online", retry);
    };
  }, [id]);

  return (
    <NoPicture>
      {failed ? texts.catches.photoInCloud : texts.catches.photoComing}
    </NoPicture>
  );
}

function NoPicture({ children }: { children: string }) {
  return (
    <span className="flex min-h-40 items-center justify-center rounded-xl bg-mist p-4 text-center">
      {children}
    </span>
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
