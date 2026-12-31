import type { Row } from "@me-pico/domain";
import { useState } from "react";
import { db } from "../db";
import { addSpotPhoto, deletePhoto } from "../db/photos";
import { DeleteButton, SaveFailed } from "../form";
import { PhotoPicker, SavedPhoto } from "../photos/Photo";
import type { PreparedPhoto } from "../photos/preparePhoto";
import { keepStorage } from "../storage";
import { texts } from "../texts";

/** Saved as they are picked: there is no form to wait for. */
export function SpotPhotos({
  spot,
  photos,
}: {
  spot: Row<"spots">;
  photos: Row<"photos">[];
}) {
  const [preparing, setPreparing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string>();

  async function add(photo: PreparedPhoto) {
    setFailed(false);
    try {
      await addSpotPhoto(db, spot.id, photo);
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
  }

  return (
    <div>
      {photos.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-2">
          {photos.map(({ id }, index) => {
            const open = id === openId;
            return (
              <li key={id} className={open ? "col-span-2" : ""}>
                <button
                  type="button"
                  aria-expanded={open}
                  className="block w-full"
                  onClick={() => {
                    setOpenId(open ? undefined : id);
                  }}
                >
                  <SavedPhoto
                    id={id}
                    alt={texts.spots.photoOf(index + 1, spot.name)}
                    className={open ? "" : "aspect-square object-cover"}
                  />
                </button>
                {open && (
                  <DeleteButton
                    label={texts.spots.deletePhoto}
                    question={texts.spots.confirmDeletePhoto}
                    onConfirm={() => deletePhoto(db, id)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <PhotoPicker
        label={texts.spots.addPhoto}
        preparing={preparing}
        onPreparing={setPreparing}
        onPick={add}
      />
      {failed && <SaveFailed />}
    </div>
  );
}
