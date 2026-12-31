import { Link } from "react-router";
import { Screen } from "./Screen";
import { texts } from "./texts";

export function NotFound() {
  return (
    <Screen title={texts.notFound.title}>
      <Link to="/salidas" className="btn">
        {texts.notFound.back}
      </Link>
    </Screen>
  );
}
