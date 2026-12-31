import { useRegisterSW } from "virtual:pwa-register/react";
import { texts } from "./texts";

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-4 top-[max(1rem,env(safe-area-inset-top))] mx-auto flex max-w-lg flex-wrap items-center justify-end gap-2 rounded-2xl bg-deep p-3 pl-5 text-white"
    >
      <span className="flex-1 basis-48">{texts.update.available}</span>
      <button
        type="button"
        className="min-h-13 px-4 font-bold"
        onClick={() => {
          setNeedRefresh(false);
        }}
      >
        {texts.update.later}
      </button>
      <button
        type="button"
        className="min-h-13 rounded-xl bg-white px-6 font-bold text-deep"
        onClick={() => void updateServiceWorker()}
      >
        {texts.update.reload}
      </button>
    </div>
  );
}
