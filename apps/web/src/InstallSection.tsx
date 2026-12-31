import { promptInstall, useInstallState } from "./install";
import { texts } from "./texts";

export function InstallSection() {
  const state = useInstallState();

  return (
    <section className="rounded-2xl bg-mist p-5">
      <h2 className="mb-2 text-xl font-bold">{texts.install.title}</h2>
      {state === "installed" ? (
        <p>{texts.install.done}</p>
      ) : (
        <>
          <p className="mb-4">{texts.install.why}</p>
          {state === "promptable" && (
            <button
              type="button"
              className="btn w-full"
              onClick={() => void promptInstall()}
            >
              {texts.install.button}
            </button>
          )}
          {state === "ios" && (
            <ol className="list-decimal space-y-2 pl-6 marker:font-bold">
              {texts.install.iosSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          )}
          {state === "manual" && <p>{texts.install.manual}</p>}
        </>
      )}
    </section>
  );
}
