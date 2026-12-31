import type { BackupProblem } from "@me-pico/domain";
import { useRef, useState } from "react";
import { cloud } from "../account/cloud";
import { db } from "../db";
import { restore } from "../db/write";
import { downloadMissing } from "../sync/photos";
import { texts } from "../texts";
import { dayAndTime } from "../trips/format";
import type { OpenedBackup } from "./file";

type State =
  | { step: "ready" | "exporting" | "reading" | "export-failed" }
  | { step: "exported"; name: string; missing: number }
  | { step: "asking"; opened: OpenedBackup; isFromOther: boolean }
  | { step: "importing" }
  | { step: "imported"; count: number }
  | { step: "import-failed"; problem: BackupProblem | "failed" };

export function BackupSection() {
  const [state, setState] = useState<State>({ step: "ready" });
  const input = useRef<HTMLInputElement>(null);
  const isBusy = ["exporting", "reading", "importing"].includes(state.step);
  const problem =
    state.step === "export-failed"
      ? texts.backup.exportFailed
      : state.step === "import-failed" && texts.backup.problems[state.problem];

  async function save() {
    setState({ step: "exporting" });
    try {
      if (cloud && navigator.onLine) await downloadMissing(db, cloud);
      const { exportAll } = await import("./file");
      const { name, blob, missing } = await exportAll(db);
      download(name, blob);
      setState({ step: "exported", name, missing });
    } catch (error) {
      console.error(error);
      setState({ step: "export-failed" });
    }
  }

  async function open(file: File) {
    setState({ step: "reading" });
    try {
      const { openBackup } = await import("./file");
      const opened = await openBackup(file);
      if (typeof opened === "string") {
        setState({ step: "import-failed", problem: opened });
        return;
      }
      const account = await db.account.toCollection().first();
      const { account_id } = opened.backup;
      const isFromOther = Boolean(
        account && account_id && account.id !== account_id,
      );
      setState({ step: "asking", opened, isFromOther });
    } catch (error) {
      console.error(error);
      setState({ step: "import-failed", problem: "failed" });
    }
  }

  async function bringBack({ backup, pictures }: OpenedBackup) {
    setState({ step: "importing" });
    try {
      const count = await restore(db, backup, pictures);
      setState({ step: "imported", count });
    } catch (error) {
      console.error(error);
      setState({ step: "import-failed", problem: "failed" });
    }
  }

  return (
    <section className="rounded-2xl bg-mist p-5">
      <h2 className="mb-2 text-xl font-bold">{texts.backup.title}</h2>
      <p className="mb-4">{texts.backup.why}</p>
      <button
        type="button"
        className="btn w-full"
        disabled={isBusy}
        onClick={() => void save()}
      >
        {state.step === "exporting"
          ? texts.backup.exporting
          : texts.backup.export}
      </button>
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip"
        aria-label={texts.backup.import}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Empty it, so picking the same file again counts as a change.
          event.target.value = "";
          if (file) void open(file);
        }}
      />
      {state.step !== "asking" && (
        <button
          type="button"
          className="mt-2 btn-outline w-full"
          disabled={isBusy}
          onClick={() => input.current?.click()}
        >
          {state.step === "reading"
            ? texts.backup.reading
            : state.step === "importing"
              ? texts.backup.importing
              : texts.backup.import}
        </button>
      )}

      {state.step === "asking" && (
        <Question
          opened={state.opened}
          isFromOther={state.isFromOther}
          onCancel={() => {
            setState({ step: "ready" });
          }}
          onConfirm={() => void bringBack(state.opened)}
        />
      )}
      <div role="status">
        {state.step === "exported" && (
          <p className="mt-4 font-bold break-words">
            {texts.backup.exported(state.name)}
          </p>
        )}
        {state.step === "exported" && state.missing > 0 && (
          <p className="mt-2">{texts.backup.missingPhotos(state.missing)}</p>
        )}
        {state.step === "imported" && (
          <p className="mt-4 font-bold">{texts.backup.imported(state.count)}</p>
        )}
      </div>
      {problem && (
        <p
          role="alert"
          className="mt-4 rounded-xl border-2 border-float bg-white p-4"
        >
          {problem}
        </p>
      )}
    </section>
  );
}

function Question({
  opened: { backup },
  isFromOther,
  onCancel,
  onConfirm,
}: {
  opened: OpenedBackup;
  isFromOther: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div role="group" className="mt-4 rounded-xl bg-white p-4">
      <p className="font-bold">
        {texts.backup.found(dayAndTime(new Date(backup.exported_at)))}
      </p>
      <ul>
        {summary(backup.tables).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <p className="mt-2">{texts.backup.whatHappens}</p>
      {isFromOther && (
        <p className="mt-2 font-bold">{texts.backup.otherAccount}</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="btn-plain" onClick={onCancel}>
          {texts.form.cancel}
        </button>
        <button type="button" autoFocus className="btn" onClick={onConfirm}>
          {texts.backup.confirm}
        </button>
      </div>
    </div>
  );
}

/** "12 salidas", "3 spots": what the person would see, without the deleted ones. */
function summary(tables: OpenedBackup["backup"]["tables"]): string[] {
  const { gear_rods, gear_reels, gear_lines, gear_lures, setups } = tables;
  const groups = {
    trips: tables.trips,
    catches: tables.catches,
    spots: tables.spots,
    gear: [gear_rods, gear_reels, gear_lines, gear_lures, setups].flat(),
    photos: tables.photos,
  };
  return (Object.keys(groups) as (keyof typeof groups)[]).flatMap((group) => {
    const count = groups[group].filter((row) => !row.deleted_at).length;
    const [one = "", many = ""] = texts.backup.counts[group];
    return count > 0 ? `${count.toString()} ${count === 1 ? one : many}` : [];
  });
}

function download(name: string, blob: Blob) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The browser reads it after this. Freed at once, some save an empty file.
  setTimeout(() => {
    URL.revokeObjectURL(link.href);
  }, 60_000);
}
