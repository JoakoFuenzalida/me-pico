import type { ReactNode } from "react";
import { NavLink, useLocation } from "react-router";
import { texts } from "./texts";

const tabs: { to: string; label: string; icon: ReactNode }[] = [
  {
    to: "/salidas",
    label: texts.nav.trips,
    icon: (
      <path d="M6 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6zM6 3v18M10 8h5M10 12h5" />
    ),
  },
  {
    to: "/spots",
    label: texts.nav.spots,
    icon: (
      <>
        <path d="M12 21c4-4.500 7-7.800 7-11.500a7 7 0 0 0-14 0C5 13.200 8 16.500 12 21z" />
        <circle cx="12" cy="9.500" r="2.500" />
      </>
    ),
  },
  {
    to: "/equipo",
    label: texts.nav.gear,
    icon: (
      <path d="M12 3v11.500a4 4 0 1 1-8 0V12l3 2.500M12 3a1.500 1.500 0 1 0 0-.010M16 21 20 3" />
    ),
  },
  {
    to: "/ajustes",
    label: texts.nav.settings,
    icon: <path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4" />,
  },
];

/** The bar is the water: the bobber floats over the open section and dips when it changes. */
export function BottomNav() {
  const { pathname } = useLocation();
  const active = tabs.findIndex(
    ({ to }) => pathname === to || pathname.startsWith(`${to}/`),
  );

  return (
    <nav aria-label={texts.nav.label} className="fixed inset-x-0 bottom-0">
      <div className="relative mx-auto h-5 max-w-lg">
        {active >= 0 && (
          <div
            data-testid="bobber"
            className="absolute -top-4 w-1/4 transition-[left] duration-300 motion-reduce:transition-none"
            style={{ left: `${(active * 25).toString()}%` }}
          >
            <svg
              key={active}
              viewBox="0 0 32 48"
              className="mx-auto h-12 w-8 animate-dip motion-reduce:animate-none"
              aria-hidden="true"
            >
              <g transform="rotate(12 16 30)">
                <path
                  d="M16 6v10"
                  className="stroke-deep"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle
                  cx="16"
                  cy="28"
                  r="12"
                  className="fill-white stroke-deep"
                  strokeWidth="2"
                />
                <path d="M4 28a12 12 0 0 1 24 0z" className="fill-float" />
              </g>
            </svg>
          </div>
        )}
      </div>
      <svg className="relative -mt-2 block h-3 w-full" aria-hidden="true">
        <pattern
          id="waves"
          width="48"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <path d="M0 8q12-10 24 0t24 0v5H0z" className="fill-deep" />
        </pattern>
        <rect width="100%" height="12" fill="url(#waves)" />
      </svg>
      <div className="relative -mt-px bg-deep pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {tabs.map(({ to, label, icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className="flex min-h-16 flex-col items-center justify-center gap-1 text-base text-white aria-[current=page]:font-bold"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-6 fill-none stroke-current stroke-2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {icon}
                </svg>
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
