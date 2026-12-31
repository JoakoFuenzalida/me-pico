import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { BottomNav } from "./BottomNav";
import { InstallSection } from "./InstallSection";
import { NotFound } from "./NotFound";
import { Screen } from "./Screen";
import { texts } from "./texts";
import { EditCatch, NewCatch } from "./trips/CatchForm";
import { EditTrip, NewTrip } from "./trips/TripForm";
import { TripList } from "./trips/TripList";
import { TripPage } from "./trips/TripPage";
import { UpdatePrompt } from "./UpdatePrompt";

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

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/salidas" replace />} />
        <Route path="/salidas" element={<TripList />} />
        <Route path="/salidas/nueva" element={<NewTrip />} />
        <Route path="/salidas/:id" element={<TripPage />} />
        <Route path="/salidas/:id/editar" element={<EditTrip />} />
        <Route path="/salidas/:tripId/capturas/nueva" element={<NewCatch />} />
        <Route path="/salidas/:tripId/capturas/:id" element={<EditCatch />} />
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
