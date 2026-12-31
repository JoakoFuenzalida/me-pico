import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { db } from "../db";
import { listGear } from "../db/gear";
import {
  archiveSetup,
  findSetup,
  updateSetup,
  type SetupFields,
  type SetupWithGear,
} from "../db/setups";
import { create, remove, update } from "../db/write";
import { DeleteButton, PickField, readForm, SaveFailed } from "../form";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { describeDrag } from "./format";

export function NewSetup() {
  return (
    <Screen title={texts.setups.newTitle}>
      <SetupForm
        save={(fields) =>
          create(db, "setups", { ...fields, archived_at: null })
        }
      />
    </Screen>
  );
}

export function EditSetup() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const found = useLiveQuery(() => findSetup(db, id), [id]);

  if (found === undefined) return null;
  if (found === null) return <NotFound />;
  const { setup, used } = found;
  const leave = () => navigate("/equipo", { replace: true });

  return (
    <Screen title={texts.setups.editTitle}>
      {setup.archived_at ? (
        <div className="mb-6 rounded-2xl bg-mist p-5">
          <p className="mb-4">{texts.setups.isArchived}</p>
          <button
            type="button"
            className="btn-outline w-full"
            onClick={() =>
              void update(db, "setups", id, { archived_at: null }).then(leave)
            }
          >
            {texts.setups.restore}
          </button>
        </div>
      ) : (
        used && <p className="mb-6">{texts.setups.isUsed}</p>
      )}
      <Drag found={found} />
      <SetupForm found={found} save={(fields) => updateSetup(db, id, fields)} />
      {used && !setup.archived_at && (
        <button
          type="button"
          className="mt-4 btn-plain w-full"
          onClick={() => void archiveSetup(db, id).then(leave)}
        >
          {texts.setups.archive}
        </button>
      )}
      {!used && (
        <DeleteButton
          label={texts.setups.delete}
          question={texts.setups.confirmDelete}
          onConfirm={async () => {
            await remove(db, "setups", id);
            await leave();
          }}
        />
      )}
    </Screen>
  );
}

function Drag({ found }: { found: SetupWithGear }) {
  const { kg, why } = describeDrag(found);
  return (
    <section className="mb-6 rounded-2xl bg-mist p-5">
      <h2 className="font-bold">{texts.setups.drag}</h2>
      {kg && <p className="text-3xl font-extrabold">{kg}</p>}
      <p className="mt-1">{why}</p>
    </section>
  );
}

async function listPieces() {
  return {
    rods: await listGear(db, { table: "gear_rods" }),
    reels: await listGear(db, { table: "gear_reels" }),
    lines: await listGear(db, { table: "gear_lines", role: "main" }),
    leaders: await listGear(db, { table: "gear_lines", role: "leader" }),
  };
}

function SetupForm({
  found,
  save,
}: {
  found?: SetupWithGear;
  save: (fields: SetupFields) => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const pieces = useLiveQuery(listPieces);
  if (!pieces) return null;

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    try {
      await save({
        name: value("name"),
        rod_id: value("rod") || null,
        reel_id: value("reel") || null,
        line_id: value("line") || null,
        leader_id: value("leader") || null,
      });
    } catch (error) {
      console.error(error);
      setFailed(true);
      return;
    }
    void keepStorage();
    await navigate("/equipo", { replace: true });
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-6">
      <div>
        <label className="block font-bold">
          {texts.gear.name}
          <input
            name="name"
            required
            pattern=".*\S.*"
            autoComplete="off"
            aria-describedby="name-hint"
            defaultValue={found?.setup.name}
            className="mt-1 field font-normal"
          />
        </label>
        <p id="name-hint" className="mt-2 text-base">
          {texts.setups.nameHint}
        </p>
      </div>
      <PickField
        empty={texts.setups.noPiece}
        label={texts.setups.rod}
        name="rod"
        items={pieces.rods}
        current={found?.rod}
      />
      <PickField
        empty={texts.setups.noPiece}
        label={texts.setups.reel}
        name="reel"
        items={pieces.reels}
        current={found?.reel}
      />
      <PickField
        empty={texts.setups.noPiece}
        label={texts.setups.line}
        name="line"
        items={pieces.lines}
        current={found?.line}
      />
      <PickField
        empty={texts.setups.noPiece}
        label={texts.setups.leader}
        name="leader"
        items={pieces.leaders}
        current={found?.leader}
      />
      {failed && <SaveFailed />}
      <button type="submit" className="btn w-full">
        {texts.form.save}
      </button>
    </form>
  );
}
