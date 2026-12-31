import type { Draft, Row } from "@me-pico/domain";
import { useLiveQuery } from "dexie-react-hooks";
import { useState, type SubmitEvent } from "react";
import { useNavigate, useParams } from "react-router";
import { Choices } from "../Choices";
import { db } from "../db";
import { findGear, type GearTable } from "../db/gear";
import { create, remove, update } from "../db/write";
import {
  DeleteButton,
  NumberField,
  readForm,
  SaveFailed,
  toNumber,
} from "../form";
import { NotFound } from "../NotFound";
import { Screen } from "../Screen";
import { keepStorage } from "../storage";
import { texts } from "../texts";
import { gearKinds, type GearField, type GearKind } from "./kinds";

type GearValues = Record<string, string | number | null>;

function useGearKind(): GearKind | undefined {
  const { kind: slug } = useParams();
  return gearKinds.find((kind) => kind.slug === slug);
}

export function NewGear() {
  const kind = useGearKind();
  if (!kind) return <NotFound />;
  return (
    <Screen title={kind.texts.newTitle}>
      <GearForm kind={kind} save={(draft) => create(db, kind.table, draft)} />
    </Screen>
  );
}

export function EditGear() {
  const { id = "" } = useParams();
  const kind = useGearKind();
  const navigate = useNavigate();
  const item = useLiveQuery(
    () => (kind ? findGear(db, kind, id) : null),
    [kind, id],
  );

  if (item === undefined) return null;
  if (!kind || item === null) return <NotFound />;
  return (
    <Screen title={kind.texts.editTitle}>
      <GearForm
        kind={kind}
        item={item}
        save={(draft) => update(db, kind.table, id, draft)}
      />
      <DeleteButton
        label={kind.texts.delete}
        question={kind.texts.confirmDelete}
        onConfirm={async () => {
          await remove(db, kind.table, id);
          await navigate("/equipo", { replace: true });
        }}
      />
    </Screen>
  );
}

function GearForm({
  kind,
  item,
  save,
}: {
  kind: GearKind;
  item?: Row<GearTable>;
  save: (draft: Draft<GearTable>) => Promise<unknown>;
}) {
  const navigate = useNavigate();
  const [problem, setProblem] = useState<"failed" | "range">();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = readForm(event);
    const values: GearValues = Object.fromEntries(
      kind.fields.map(({ key, type }) => [
        key,
        type === "number" ? toNumber(value(key)) : value(key) || null,
      ]),
    );
    if (Number(values.lure_min_g) > Number(values.lure_max_g ?? Infinity)) {
      setProblem("range");
      return;
    }
    try {
      // The table's own schema checks it before it is written.
      await save({
        name: value("name"),
        ...blank(kind),
        ...values,
        notes: value("notes"),
      });
    } catch (error) {
      console.error(error);
      setProblem("failed");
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
            defaultValue={item?.name}
            className="mt-1 field font-normal"
          />
        </label>
        <p id="name-hint" className="mt-2 text-base">
          {texts.gear.nameHint}
        </p>
      </div>
      {kind.fields.map((field) => (
        <GearInput
          key={field.key}
          field={field}
          value={(item as GearValues | undefined)?.[field.key] ?? null}
        />
      ))}
      <label className="block font-bold">
        {texts.gear.notes}
        <textarea
          name="notes"
          rows={3}
          defaultValue={item?.notes}
          className="mt-1 field font-normal"
        />
      </label>
      {problem === "range" && (
        <p role="alert" className="rounded-xl border-2 border-float p-4">
          {texts.gear.minOverMax}
        </p>
      )}
      {problem === "failed" && <SaveFailed />}
      <button type="submit" className="btn w-full">
        {texts.form.save}
      </button>
    </form>
  );
}

/** What the form does not ask for. Leaders have no PE. */
function blank({ role }: GearKind): GearValues {
  return role ? { role, pe_rating: null } : {};
}

function GearInput({
  field,
  value,
}: {
  field: GearField;
  value: string | number | null;
}) {
  if (field.type === "number") {
    return (
      <NumberField
        label={field.label}
        name={field.key}
        hint={field.hint}
        value={value === null ? null : Number(value)}
      />
    );
  }
  if (field.type === "choice") {
    return (
      <Choices
        legend={field.label}
        name={field.key}
        defaultValue={value?.toString() ?? ""}
        options={[
          ...Object.entries(field.options).map(([value, label]) => ({
            value,
            label,
          })),
          { value: "", label: texts.gear.unknown },
        ]}
      />
    );
  }
  return (
    <label className="block font-bold">
      {field.label}
      <input
        name={field.key}
        autoComplete="off"
        defaultValue={value ?? ""}
        className="mt-1 field font-normal"
      />
    </label>
  );
}
