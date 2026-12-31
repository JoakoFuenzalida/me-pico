import { useState, type SubmitEvent } from "react";
import { texts } from "../texts";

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
