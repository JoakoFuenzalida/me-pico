import type { ReactNode } from "react";
import { texts } from "./texts";

export function Screen({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-lg px-5 pt-[max(2rem,env(safe-area-inset-top))] pb-40">
      <title>{`${title} | ${texts.appName}`}</title>
      <h1 className="mb-6 text-4xl font-extrabold tracking-tight break-words">
        {title}
      </h1>
      {children}
    </main>
  );
}
