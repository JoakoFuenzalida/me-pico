import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AccountSection } from "./account/AccountSection";
import { BackupSection } from "./backup/BackupSection";
import { BottomNav } from "./BottomNav";
import { EditGear, NewGear } from "./gear/GearForm";
import { GearList } from "./gear/GearList";
import { EditSetup, NewSetup } from "./gear/SetupForm";
import { InstallSection } from "./InstallSection";
import { NotFound } from "./NotFound";
import { Screen } from "./Screen";
import { texts } from "./texts";
import { EditCatch, NewCatch } from "./trips/CatchForm";
import { EditTrip, NewTrip } from "./trips/TripForm";
import { TripList } from "./trips/TripList";
import { TripPage } from "./trips/TripPage";
import { EditSpot, NewSpot } from "./spots/SpotForm";
import { MapZones } from "./spots/MapZones";
import { SpotList } from "./spots/SpotList";
import { SpotPage } from "./spots/SpotPage";
import { UpdatePrompt } from "./UpdatePrompt";

function Settings() {
  return (
    <Screen title={texts.nav.settings}>
      <div className="space-y-6">
        <AccountSection />
        <BackupSection />
        <InstallSection />
      </div>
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
        <Route path="/spots" element={<SpotList />} />
        <Route path="/spots/nuevo" element={<NewSpot />} />
        <Route path="/spots/mapa" element={<MapZones />} />
        <Route path="/spots/:id" element={<SpotPage />} />
        <Route path="/spots/:id/editar" element={<EditSpot />} />
        <Route path="/equipo" element={<GearList />} />
        <Route path="/equipo/combos/nuevo" element={<NewSetup />} />
        <Route path="/equipo/combos/:id" element={<EditSetup />} />
        <Route path="/equipo/:kind/nuevo" element={<NewGear />} />
        <Route path="/equipo/:kind/:id" element={<EditGear />} />
        <Route path="/ajustes" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <BottomNav />
      <UpdatePrompt />
    </BrowserRouter>
  );
}
