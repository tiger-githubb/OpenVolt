import { Link2Off } from "lucide-react";

import { Notice } from "../report/notice";
import { texts } from "../texts";

type UnknownLinkNoticeProps = { hasHomeZone: boolean };

export function UnknownLinkNotice({ hasHomeZone }: UnknownLinkNoticeProps) {
  const { title, advice, homeAdvice } = texts.share.unknownLink;
  return (
    // Sur téléphone, la recherche a besoin de toute la place.
    <div className="max-sm:group-has-data-searching/card:hidden">
      <Notice icon={<Link2Off aria-hidden />} title={title} takesFocus>
        {hasHomeZone ? homeAdvice : advice}
      </Notice>
    </div>
  );
}
