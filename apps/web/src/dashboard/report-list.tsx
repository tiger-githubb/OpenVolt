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
  /** Absent quand tout est affiché. */
  onShowMore: (() => void) | undefined;
};

export function ReportList(props: ReportListProps) {
  const { reports, now, isBusy, onShowMore } = props;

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
              <ReportRow key={report.id} report={report} now={now} />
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

function ReportRow({ report, now }: { report: DetailedReport; now: number }) {
  const { name, prefecture } = findZoneName(report.zoneId);
  const { shortPhoneCode, consideration } = report;

  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-medium">
          {name}{" "}
          <span className="font-normal text-muted-foreground">
            {prefecture}
          </span>
        </p>
        <Badge variant={consideration === "counted" ? "secondary" : "outline"}>
          {dashboardTexts.reports.considerations[consideration]}
        </Badge>
      </div>
      <p>{dashboardTexts.reports.answers[report.answer]}</p>
      <p className="text-sm text-muted-foreground">
        {describeReportTimes(report, now)}
      </p>
      <p className="text-sm text-muted-foreground">
        {shortPhoneCode === null
          ? dashboardTexts.reports.erasedPhone
          : dashboardTexts.reports.phone(shortPhoneCode)}
      </p>
    </li>
  );
}
