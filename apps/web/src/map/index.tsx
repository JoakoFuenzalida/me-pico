import {
  Component,
  lazy,
  Suspense,
  type ComponentProps,
  type ReactNode,
} from "react";
import { texts } from "../texts";

// The map weighs more than the rest of the app: it loads only when it is on screen.
const SpotMapLazy = lazy(() => import("./SpotMap"));
const PointPickerLazy = lazy(() => import("./PointPicker"));
const ZoneSaverLazy = lazy(() => import("./ZoneSaver"));

/** A phone that cannot draw the map keeps everything around it. */
class MapFrame extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (this.state.failed) return <p>{texts.map.failed}</p>;
    return (
      <Suspense fallback={<p>{texts.map.loading}</p>}>
        {this.props.children}
      </Suspense>
    );
  }
}

export function SpotMap(props: ComponentProps<typeof SpotMapLazy>) {
  return (
    <MapFrame>
      <SpotMapLazy {...props} />
    </MapFrame>
  );
}

export function PointPicker(props: ComponentProps<typeof PointPickerLazy>) {
  return (
    <MapFrame>
      <PointPickerLazy {...props} />
    </MapFrame>
  );
}

export function ZoneSaver(props: ComponentProps<typeof ZoneSaverLazy>) {
  return (
    <MapFrame>
      <ZoneSaverLazy {...props} />
    </MapFrame>
  );
}
