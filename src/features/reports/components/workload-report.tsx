import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Download, Search } from "lucide-react";
import { t, useLocale } from "@/i18n";
import { localizedToast as toast } from "@/i18n/toast";
import { DatePickerField } from "@/components/form/date-picker-field";
import { SelectField } from "@/components/form/select-field";
import { AsyncButton } from "@/components/ui/async-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LoadingState } from "@/components/loading-state";
import { EmptyState } from "@/components/empty-state";
import { useAuthContext } from "@/features/auth/hooks/use-auth-context";
import { downloadFile } from "@/lib/download";
import {
  exportWorkload,
  getEmployeeReport,
  getReportSubjects,
  getTeamReport,
} from "../api/workload-api";
import type { ReportResponse } from "../schemas/reports-schema";
import {
  reportDatesSchema,
  workloadFiltersSchema,
  type ReportWorkload,
  type WorkloadFilters,
} from "../schemas/workload-schema";
import { readReportId, useReportLocation } from "../utils/report-location";
import { ReportCharts } from "./report-charts";
import { ReportSummaryCards } from "./report-summary";
import { TeamReportResults } from "./team-report-results";

const clearedDetails = {
  team_employee: undefined,
  department: undefined,
  status: undefined,
  search: undefined,
  page: undefined,
};
const futureDate = (date: Date) => date > new Date();

function readDetails(params: URLSearchParams) {
  const status = readReportId(params.get("status"), 0);
  return {
    team_employee: readReportId(params.get("team_employee")),
    department: readReportId(params.get("department")),
    status: status === "1" || status === "2" ? "" : status,
    search: (params.get("search") ?? "").trim().slice(0, 200),
    page: readReportId(params.get("page")) || "1",
  };
}

export type TeamDetailFilters = ReturnType<typeof readDetails>;

function hasChartData(data: ReportResponse) {
  return (
    Object.values(data.dict_bieudo_01).some(({ count }) => count > 0) ||
    [data.dict_bieudo_02, data.dict_bieudo_03, data.dict_bieudo_04].some(
      (chart) => Object.keys(chart).length > 0,
    )
  );
}

function matchesReport(
  applied: WorkloadFilters | null,
  { startdate, enddate, subject }: WorkloadFilters,
) {
  const draft = reportDatesSchema.safeParse({ startdate, enddate });
  return (
    applied !== null &&
    draft.success &&
    subject === applied.subject &&
    draft.data.startdate === applied.startdate &&
    draft.data.enddate === applied.enddate
  );
}

function canExportResult(
  data: ReportResponse | ReportWorkload | undefined,
  success: boolean,
) {
  return (
    success &&
    data !== undefined &&
    ("employee_counts" in data || hasChartData(data))
  );
}

function useWorkloadReport(kind: "employee" | "team") {
  const { userId, permissions } = useAuthContext();
  const canViewAll = permissions?.can_view_all_report_groups === true;
  const { params, dates, update } = useReportLocation();
  const savedSubject = readReportId(params.get(kind));
  const [applied, setApplied] = useState<WorkloadFilters | null>(() =>
    savedSubject ? { ...dates, subject: savedSubject } : null,
  );
  const form = useForm<WorkloadFilters>({
    resolver: zodResolver(workloadFiltersSchema),
    defaultValues: { ...dates, subject: savedSubject },
  });
  const [startdate, enddate, subject] = useWatch({
    control: form.control,
    name: ["startdate", "enddate", "subject"],
  });
  const matches = matchesReport(applied, { startdate, enddate, subject });
  const options = useQuery({
    queryKey: ["report-subjects", userId, kind, canViewAll],
    queryFn: ({ signal }) =>
      getReportSubjects(kind, signal, { userId, canViewAll }),
    retry: false,
  });
  const selected = options.data?.find(
    (option) => option.value === applied?.subject,
  );
  const details = readDetails(params);
  const request = buildRequest(kind, applied, details);
  const report = useQuery<ReportResponse | ReportWorkload>({
    queryKey: ["workload-report", userId, kind, request],
    queryFn: ({ signal }) =>
      kind === "team"
        ? getTeamReport(request, signal)
        : getEmployeeReport(request, signal),
    enabled: Boolean(matches && selected),
    retry: false,
    placeholderData: (previous, previousQuery) => {
      if (kind !== "team" || previousQuery?.queryKey[1] !== userId) return;
      const prior = previousQuery?.queryKey[3] as typeof request | undefined;
      return prior?.team === request.team &&
        prior?.startdate === request.startdate &&
        prior?.enddate === request.enddate
        ? previous
        : undefined;
    },
  });
  const canExport =
    Boolean(selected) &&
    matches &&
    !report.isFetching &&
    canExportResult(report.data, report.isSuccess);
  const exporting = useRef(false);
  const download = useMutation({
    mutationFn: async () => {
      const { page: _page, ...filters } = request;
      const blob = await exportWorkload(kind, filters);
      const name = (selected?.filenameLabel ?? "").replace(
        /[\\/:*?"<>|]/g,
        "-",
      );
      const prefix = kind === "team" ? "Bao-cao-team" : "Bao-cao-nhan-vien";
      downloadFile(
        blob,
        `${prefix}_${name}_${filters.startdate}_${filters.enddate}.xlsx`,
      );
    },
    onSuccess: () => toast.success(t("reports", "Đã tạo tệp Excel.")),
    onSettled: () => {
      exporting.current = false;
    },
  });
  const submit = form.handleSubmit((values) => {
    if (!options.data?.some((option) => option.value === values.subject)) {
      form.setError("subject", {
        message: t("reports", "Vui lòng chọn đối tượng báo cáo."),
      });
      return;
    }
    setApplied(values);
    update({
      startdate: values.startdate,
      enddate: values.enddate,
      [kind]: values.subject,
      ...(kind === "team" ? clearedDetails : {}),
    });
    if (
      matches &&
      (kind === "employee" ||
        Object.entries(details).every(([key, value]) =>
          key === "page" ? value === "1" : !value,
        ))
    )
      void report.refetch();
  });
  return {
    form,
    options,
    download,
    report,
    submit,
    canExport,
    exporting,
    applied,
    matches,
    selected,
    details,
    update,
  };
}

export function WorkloadReport({
  kind,
}: Readonly<{ kind: "employee" | "team" }>) {
  useLocale();
  const {
    form,
    options,
    download,
    report,
    submit,
    canExport,
    exporting,
    applied,
    matches,
    selected,
    details,
    update,
  } = useWorkloadReport(kind);
  const label = t("reports", kind === "team" ? "Team" : "Nhân viên");

  return (
    <div className="space-y-4">
      <Card className="gap-3 p-3 sm:p-4">
        <form
          aria-label={t("reports", "Bộ lọc báo cáo")}
          onSubmit={submit}
          className="space-y-3"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <DatePickerField
              control={form.control}
              name="startdate"
              id={`${kind}-start`}
              label={t("reports", "Từ ngày")}
              required
              isDateDisabled={futureDate}
            />
            <DatePickerField
              control={form.control}
              name="enddate"
              id={`${kind}-end`}
              label={t("reports", "Đến ngày")}
              required
              isDateDisabled={futureDate}
            />
            <SelectField
              control={form.control}
              name="subject"
              id={`${kind}-subject`}
              label={label}
              required
              searchable
              isLoading={options.isPending}
              options={options.data ?? []}
              placeholder={t(
                "reports",
                kind === "team" ? "Chọn team" : "Chọn nhân viên",
              )}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <AsyncButton
              type="submit"
              icon={<Search className="size-4" />}
              disabled={!options.data?.length || download.isPending}
              loading={report.isFetching}
            >
              {t("reports", "Tra cứu")}
            </AsyncButton>
            <AsyncButton
              type="button"
              variant="outline"
              icon={<Download className="size-4" />}
              disabled={!canExport}
              loading={download.isPending}
              onClick={() => {
                if (exporting.current || !canExport) return;
                exporting.current = true;
                download.mutate();
              }}
            >
              {t("reports", "Xuất Excel")}
            </AsyncButton>
          </div>
        </form>
      </Card>
      {options.isError && (
        <div role="alert" className="flex flex-wrap items-center gap-2">
          {t("reports", "Không tải được danh sách báo cáo.")}
          <Button
            type="button"
            variant="outline"
            onClick={() => void options.refetch()}
          >
            {t("reports", "Thử lại")}
          </Button>
        </div>
      )}
      {options.data?.length === 0 && (
        <EmptyState title={t("reports", "Không có đối tượng báo cáo")} />
      )}
      {applied && !matches && (
        <p role="status">
          {t("reports", "Bấm Tra cứu để cập nhật báo cáo theo bộ lọc đã chọn.")}
        </p>
      )}
      {matches && report.isError && (
        <p role="alert">
          {t("reports", "Không tải được báo cáo. Vui lòng tra cứu lại.")}
        </p>
      )}
      {download.isError && (
        <p role="alert">
          {t("reports", "Không xuất được Excel. Vui lòng thử lại.")}
        </p>
      )}
      {matches && report.isFetching && (
        <LoadingState message={t("reports", "Đang tải báo cáo...")} />
      )}
      {matches && selected && report.data && !report.isError && (
        <WorkloadResults
          data={report.data}
          filters={details}
          busy={report.isFetching}
          onFilter={update}
        />
      )}
    </div>
  );
}

function WorkloadResults({
  data,
  filters,
  busy,
  onFilter,
}: Readonly<{
  data: ReportResponse | ReportWorkload;
  filters: TeamDetailFilters;
  busy: boolean;
  onFilter: (changes: Record<string, string | undefined>) => void;
}>) {
  if ("employee_counts" in data)
    return (
      <TeamReportResults
        data={data}
        filters={filters}
        busy={busy}
        onFilter={onFilter}
      />
    );
  if (!hasChartData(data))
    return <EmptyState title={t("reports", "Không có dữ liệu báo cáo")} />;
  return (
    <>
      <ReportSummaryCards data={data.dict_bieudo_01} />
      <ReportCharts report={data} employee />
    </>
  );
}

function buildRequest(
  kind: "employee" | "team",
  applied: WorkloadFilters | null,
  details: TeamDetailFilters,
): Record<string, string> {
  if (!applied) return {};
  const { subject, ...dates } = applied;
  if (kind === "employee") return { ...dates, employee: subject };
  const { team_employee, ...rest } = details;
  return {
    ...dates,
    team: subject,
    ...Object.fromEntries(
      Object.entries({ ...rest, employee: team_employee }).filter(
        ([, value]) => value,
      ),
    ),
  };
}
