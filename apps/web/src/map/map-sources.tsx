import { texts } from "../texts";

const LINK_CLASSES = "underline underline-offset-2";

export function MapSources() {
  return (
    <p className="pointer-events-auto relative mx-3 mb-3 self-end rounded-md bg-card/90 px-2 py-0.5 text-xs">
      ©{" "}
      <a
        href="https://www.openstreetmap.org/copyright"
        className={LINK_CLASSES}
      >
        OpenStreetMap
      </a>
      ,{" "}
      <a
        href="https://data.humdata.org/dataset/cod-ab-tgo"
        className={LINK_CLASSES}
      >
        HDX
      </a>
      {texts.map.sourcesChanged}
    </p>
  );
}
