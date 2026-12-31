import { useState, type SubmitEvent } from "react";
import { texts } from "./texts";

export const yesNo = [
  { value: "yes", label: texts.form.yes },
  { value: "no", label: texts.form.no },
];

/** Reads fields by name, trimmed. Empty if missing. Includes the button that was pressed. */
export function readForm(
  event: SubmitEvent<HTMLFormElement>,
): (name: string) => string {
  const data = new FormData(event.currentTarget, event.nativeEvent.submitter);
  return (name) => {
    const entry = data.get(name);
    return typeof entry === "string" ? entry.trim() : "";
  };
}

/** A figure above zero, or nothing. Read it with `toNumber`. */
export function NumberField({
  label,
  name,
  value,
  hint,
  onText,
}: {
  label: string;
  name: string;
  value: number | null | undefined;
  hint?: string | undefined;
  onText?: (text: string) => void;
}) {
  const hintId = `${name}-hint`;
  return (
    <div>
      <label className="block font-bold">
        {label}
        <input
          name={name}
          // Not type="number": some keyboards only offer a comma, others only a dot.
          inputMode="decimal"
          autoComplete="off"
          pattern="\s*(?=.*[1-9])[0-9]{1,6}([.,][0-9]{1,2})?\s*"
          title={texts.form.numberFormat}
          defaultValue={value?.toString().replace(".", ",")}
          aria-describedby={hint && hintId}
          onChange={(event) => onText?.(event.target.value)}
          className="mt-1 field font-normal"
        />
      </label>
      {hint && (
        <p id={hintId} className="mt-2 text-base">
          {hint}
        </p>
      )}
    </div>
  );
}

export function toNumber(text: string): number | null {
  return text ? Number(text.replace(",", ".")) : null;
}

interface Named {
  id: string;
  name: string;
}

/** One of the things the person saved, or none. */
export function PickField({
  label,
  name,
  items,
  current,
  empty,
  onChange,
}: {
  label: string;
  name: string;
  items: Named[];
  current: Named | undefined;
  empty: string;
  onChange?: (id: string) => void;
}) {
  // One deleted or archived stays here: what is being edited still has it.
  const isListed = !current || items.some(({ id }) => id === current.id);
  const options = isListed ? items : [current, ...items];
  return (
    <label className="block font-bold">
      {label}
      <select
        name={name}
        defaultValue={current?.id ?? ""}
        onChange={(event) => onChange?.(event.target.value)}
        className="mt-1 field font-normal"
      >
        <option value="">{empty}</option>
        {options.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SaveFailed() {
  return (
    <p role="alert" className="rounded-xl border-2 border-float p-4">
      {texts.form.saveFailed}
    </p>
  );
}

/** Asks once more, in place, before deleting. */
export function DeleteButton({
  label,
  question,
  onConfirm,
}: {
  label: string;
  question: string;
  onConfirm: () => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);

  if (!asking) {
    return (
      <button
        type="button"
        className="mt-4 btn-plain w-full"
        onClick={() => {
          setAsking(true);
        }}
      >
        {label}
      </button>
    );
  }
  return (
    <div role="group" className="mt-6 rounded-2xl bg-mist p-5">
      <p className="mb-4 font-bold">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          autoFocus
          className="btn-plain"
          onClick={() => {
            setAsking(false);
          }}
        >
          {texts.form.cancel}
        </button>
        <button type="button" className="btn" onClick={() => void onConfirm()}>
          {texts.form.confirmYes}
        </button>
      </div>
    </div>
  );
}
