import { useRegisterSW } from "virtual:pwa-register/react";
import { texts } from "./texts";

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div className="update" role="status">
      <span>{texts.update.available}</span>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          setNeedRefresh(false);
        }}
      >
        {texts.update.later}
      </button>
      <button type="button" onClick={() => void updateServiceWorker()}>
        {texts.update.reload}
      </button>
    </div>
  );
}
