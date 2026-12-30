import { zones } from "@openvolt/core/zones";
import { Button } from "@openvolt/ui/components/button";
import { CircleAlert, CircleCheck } from "lucide-react";

import { describeNewsReport, texts } from "../texts";
import { usePhoneTime } from "../zone-status/phone-time";
import { Notice } from "./notice";
import type { ReportNews, ReportOutbox } from "./report-outbox";

type ReportNewsNoticeProps = {
  news: ReportNews;
  now: number;
  takesFocus: boolean;
  onDismiss: () => void;
};

/** Dit une fois ce qu'est devenue une réponse refusée, abandonnée ou tardive. */
export function ReportNewsNotice(props: ReportNewsNoticeProps) {
  const { news, now, takesFocus, onDismiss } = props;
  const { report, reason } = news;
  const { title, advice } =
    reason === "late" || reason === "expired" || reason === "undated"
      ? texts.report.news[reason]
      : texts.report.refusals[reason];
  const zone = zones.find(({ id }) => id === report.zoneId);
  return (
    <div className="flex flex-col gap-2">
      <Notice
        icon={
          reason === "late" ? (
            <CircleCheck aria-hidden />
          ) : (
            <CircleAlert aria-hidden />
          )
        }
        title={title}
        takesFocus={takesFocus}
      >
        <p>
          {describeNewsReport(report, {
            zoneName: zone?.name,
            // L'heure du téléphone a reculé : cette ancienneté serait fausse.
            now: reason === "undated" ? undefined : now,
          })}
        </p>
        <p>{advice}</p>
      </Notice>
      <Button variant="outline" onClick={onDismiss}>
        {texts.report.dismiss}
      </Button>
    </div>
  );
}

type OtherZonesNewsProps = {
  outbox: ReportOutbox;
  /** Sa fiche affiche déjà la sienne. */
  shownZoneId: string | undefined;
};

/** Le sort des réponses données ailleurs que dans la fiche ouverte. */
export function OtherZonesNews({ outbox, shownZoneId }: OtherZonesNewsProps) {
  const now = usePhoneTime();
  return outbox.news
    .filter(({ report }) => report.zoneId !== shownZoneId)
    .map((news) => (
      <ReportNewsNotice
        key={news.report.submissionId}
        news={news}
        now={now}
        takesFocus={false}
        onDismiss={() => {
          outbox.dismissNews(news.report.zoneId);
        }}
      />
    ));
}
