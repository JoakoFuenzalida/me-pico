import { texts } from "./texts";
import { UpdatePrompt } from "./UpdatePrompt";

export function App() {
  return (
    <>
      <main>
        <img src="/icon.svg" alt="" width="96" height="96" />
        <h1>{texts.appName}</h1>
        <p className="tagline">{texts.tagline}</p>
        <p>{texts.empty}</p>
      </main>
      <UpdatePrompt />
    </>
  );
}
