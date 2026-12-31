import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router";
import { BottomNav } from "./BottomNav";
import { useInstallState } from "./install";
import { InstallSection } from "./InstallSection";
import { Screen } from "./Screen";
import { texts } from "./texts";
import { UpdatePrompt } from "./UpdatePrompt";

function Trips() {
  const install = useInstallState();
  return (
    <Screen title={texts.nav.trips}>
      <p className="text-2xl leading-snug font-semibold">{texts.trips.empty}</p>
      <p className="my-6">{texts.trips.soon}</p>
      {install !== "installed" && (
        <Link to="/ajustes" className="btn">
          {texts.trips.install}
        </Link>
      )}
    </Screen>
  );
}

function Spots() {
  return (
    <Screen title={texts.nav.spots}>
      <p className="text-2xl leading-snug font-semibold">{texts.spots.empty}</p>
      <p className="my-6">{texts.spots.privacy}</p>
    </Screen>
  );
}

function Gear() {
  return (
    <Screen title={texts.nav.gear}>
      <p className="text-2xl leading-snug font-semibold">{texts.gear.empty}</p>
    </Screen>
  );
}

function Settings() {
  return (
    <Screen title={texts.nav.settings}>
      <InstallSection />
    </Screen>
  );
}

function NotFound() {
  return (
    <Screen title={texts.notFound.title}>
      <Link to="/salidas" className="btn">
        {texts.notFound.back}
      </Link>
    </Screen>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/salidas" replace />} />
        <Route path="/salidas" element={<Trips />} />
        <Route path="/spots" element={<Spots />} />
        <Route path="/equipo" element={<Gear />} />
        <Route path="/ajustes" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <BottomNav />
      <UpdatePrompt />
    </BrowserRouter>
  );
}
