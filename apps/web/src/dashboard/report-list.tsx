import type { DetailedReport } from "@openvolt/core/admin";
import { Badge } from "@openvolt/ui/components/badge";
import { Button } from "@openvolt/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@openvolt/ui/components/card";

import { dashboardTexts, describeReportTimes } from "./dashboard-texts";
import { findZoneName } from "./find-zone";

type ReportListProps = {
  reports: DetailedReport[];
  now: number;
  isBusy: boolean;
  /** Le signalement qu'on vient de masquer ou de rétablir. */
  changedReportId: number | undefined;
  onChangeVisibility: (change: Pick<DetailedReport, "id" | "isHidden">) => void;
  /** Absent quand tout est affiché. */
  onShowMore: (() => void) | undefined;
};

export function ReportList(props: ReportListProps) {
  const { reports, now, isBusy, changedReportId, onShowMore } = props;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 id="reports-title">{dashboardTexts.reports.title}</h2>
        </CardTitle>
        <CardDescription>{dashboardTexts.reports.explanation}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {reports.length === 0 ? (
          <p>{dashboardTexts.reports.none}</p>
        ) : (
          <ol
            aria-labelledby="reports-title"
            className="flex flex-col divide-y"
          >
            {reports.map((report) => (
              <ReportRow
                key={report.id}
                report={report}
                now={now}
                isBusy={isBusy}
                isChanged={report.id === changedReportId}
                onChangeVisibility={(isHidden) => {
                  props.onChangeVisibility({ id: report.id, isHidden });
                }}
              />
            ))}
          </ol>
        )}
        {onShowMore ? (
          <Button
            variant="outline"
            className="whitespace-normal"
            aria-disabled={isBusy}
            onClick={isBusy ? undefined : onShowMore}
          >
            {dashboardTexts.reports.more}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

type ReportRowProps = {
  report: DetailedReport;
  now: number;
  isBusy: boolean;
  isChanged: boolean;
  onChangeVisibility: (isHidden: boolean) => void;
};

function ReportRow(props: ReportRowProps) {
  const { report, now, isBusy, isChanged, onChangeVisibility } = props;
  const { name, prefecture } = findZoneName(report.zoneId);
  const { shortPhoneCode, consideration, isHidden } = report;
  const texts = dashboardTexts.reports;
  const times = describeReportTimes(report, now);
  const action = isHidden ? texts.restore : texts.hide;

  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">
          {name}{" "}
          <span className="font-normal text-muted-foreground">
            {prefecture}
          </span>
        </p>
        <ReportBadge consideration={consideration} isHidden={isHidden} />
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p>{texts.answers[report.answer]}</p>
          <p className="text-sm text-muted-foreground">{times}</p>
          <p className="text-sm text-muted-foreground">
            {shortPhoneCode === null
              ? texts.erasedPhone
              : texts.phone(shortPhoneCode)}
          </p>
        </div>
        <Button
          variant="outline"
          aria-label={texts.describeAction(action, name, times)}
          aria-disabled={isBusy}
          onClick={() => {
            if (!isBusy) {
              onChangeVisibility(!isHidden);
            }
          }}
        >
          {action}
        </Button>
      </div>
      {/* Toujours présent : un lecteur d'écran annonce ce qui y apparaît. */}
      <p role="status" className="text-sm">
        {isChanged ? texts.changed[isHidden ? "hidden" : "restored"] : null}
      </p>
    </li>
  );
}

/**
 * Masqué, un signalement ne compte plus. Sa prise en compte reste indiquée
 * quand elle l'empêcherait de compter une fois rétabli.
 */
function ReportBadge({
  consideration,
  isHidden,
}: Pick<DetailedReport, "consideration" | "isHidden">) {
  const { considerations, hidden } = dashboardTexts.reports;
  const isCounted = consideration === "counted";
  return (
    <span className="flex flex-wrap justify-end gap-1">
      {isHidden ? <Badge variant="default">{hidden}</Badge> : null}
      {isHidden && isCounted ? null : (
        <Badge variant={isCounted ? "secondary" : "outline"}>
          {considerations[consideration]}
        </Badge>
      )}
    </span>
  );
}
