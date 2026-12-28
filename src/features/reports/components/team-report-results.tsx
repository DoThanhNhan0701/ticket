import { useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { generatePath, Link } from "react-router-dom";
import { t } from "@/i18n";
import { APP_ROUTES } from "@/constants/routes";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { employeeLabel } from "../api/workload-api";
import type { ReportWorkload } from "../schemas/workload-schema";

const pageSize = 10;
const statusColumns = (data: ReportWorkload) =>
  data.statuses.filter(({ id }) => id !== 1 && id !== 2);
type DetailFilters = Record<
  "team_employee" | "department" | "status" | "search" | "page",
  string
>;
type UpdateFilters = (changes: Record<string, string | undefined>) => void;

function TicketLink({ id, code }: Readonly<{ id: number; code: string }>) {
  return (
    <Link
      className="font-medium text-primary underline-offset-4 hover:underline"
      to={generatePath(APP_ROUTES.requests.detail, { ticketID: String(id) })}
    >
      {code}
    </Link>
  );
}

function TeamMetrics({ data }: Readonly<{ data: ReportWorkload }>) {
  return (
    <Card className="gap-3 p-4">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div>
          <dt>{t("reports", "Thành viên đang xử lý")}</dt>
          <dd className="text-xl font-semibold">
            {data.working_members}/{data.member_count}
          </dd>
        </div>
        <div>
          <dt>{t("reports", "Yêu cầu")}</dt>
          <dd className="text-xl font-semibold">{data.ticket_count}</dd>
        </div>
        <div>
          <dt>{t("reports", "Đã duyệt")}</dt>
          <dd className="text-xl font-semibold">{data.approved_count}</dd>
        </div>
        <div>
          <dt>{t("reports", "Lượt phân công")}</dt>
          <dd className="text-xl font-semibold">{data.assignment_count}</dd>
        </div>
      </dl>
      <details>
        <summary className="cursor-pointer text-sm font-medium">
          {t("reports", "Yêu cầu đã duyệt")}
        </summary>
        {data.approved_tickets.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {data.approved_tickets.map((ticket) => (
              <li key={ticket.id}>
                <TicketLink id={ticket.id} code={ticket.ticket_code} />{" "}
                {ticket.title}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {t("reports", "Không có yêu cầu đã duyệt")}
          </p>
        )}
      </details>
    </Card>
  );
}

function TeamEmployeeSummary({ data }: Readonly<{ data: ReportWorkload }>) {
  const [sort, setSort] = useState({ column: "total", descending: true });
  const direction = sort.descending ? "descending" : "ascending";
  const statuses = statusColumns(data);
  const count = (
    row: ReportWorkload["employee_counts"][number],
    column: string,
  ) =>
    column === "total" ? row.ticket_count : (row.status_counts[column] ?? 0);
  const chart = [...data.employee_counts].sort(
    (left, right) => right.ticket_count - left.ticket_count,
  );
  const peak = chart[0]?.ticket_count ?? 0;
  const rows = [...chart].sort((left, right) => {
    const difference = count(left, sort.column) - count(right, sort.column);
    return sort.descending ? -difference : difference;
  });
  const columns = [
    ...statuses.map(({ id, name }) => ({ id: String(id), name })),
    { id: "total", name: t("reports", "Tổng") },
  ];

  return (
    <>
      <Card className="gap-3 p-4">
        <h2 className="font-semibold">
          {t("reports", "Tổng lượt phân công theo nhân viên")}
        </h2>
        {peak > 0 ? (
          <ul className="space-y-2">
            {chart.map((row) => (
              <li
                key={row.id}
                className="grid grid-cols-[minmax(0,12rem)_1fr_auto] items-center gap-2 text-sm"
              >
                <span
                  className="truncate"
                  title={employeeLabel(
                    row.username,
                    row.first_name,
                    row.last_name,
                  )}
                >
                  {row.username}
                </span>
                <span aria-hidden="true" className="h-3 rounded bg-muted">
                  <span
                    className="block h-full rounded bg-primary"
                    style={{ width: `${(row.ticket_count / peak) * 100}%` }}
                  />
                </span>
                <strong className="tabular-nums">{row.ticket_count}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t("reports", "Không có lượt phân công trong thời gian đã chọn.")}
          </p>
        )}
      </Card>
      <Card className="gap-2 p-4">
        <h2 className="font-semibold">
          {t("reports", "Thống kê theo nhân viên")}
        </h2>
        <Table scrollRegionLabel={t("reports", "Thống kê theo nhân viên")}>
          <TableHeader>
            <TableRow>
              <TableHead>{t("reports", "STT")}</TableHead>
              <TableHead>{t("reports", "Nhân viên")}</TableHead>
              {columns.map(({ id, name }) => (
                <TableHead
                  key={id}
                  className="whitespace-nowrap text-center"
                  aria-sort={sort.column === id ? direction : undefined}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSort({
                        column: id,
                        descending: sort.column !== id || !sort.descending,
                      })
                    }
                  >
                    {name}
                  </Button>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row, index) => (
              <TableRow key={row.id}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>
                  {employeeLabel(row.username, row.first_name, row.last_name)}
                </TableCell>
                {columns.map(({ id }) => (
                  <TableCell key={id} className="text-center tabular-nums">
                    {count(row, id)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2}>{t("reports", "Tổng cộng")}</TableCell>
              {columns.map(({ id }) => (
                <TableCell key={id} className="text-center tabular-nums">
                  {rows.reduce((total, row) => total + count(row, id), 0)}
                </TableCell>
              ))}
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </>
  );
}

function DetailsForm({
  data,
  filters,
  busy,
  onFilter,
}: Readonly<{
  data: ReportWorkload;
  filters: DetailFilters;
  busy: boolean;
  onFilter: UpdateFilters;
}>) {
  const fields = [
    {
      name: "team_employee",
      label: "Nhân viên",
      options: data.employee_counts.map((row) => ({
        id: row.id,
        name: employeeLabel(row.username, row.first_name, row.last_name),
      })),
    },
    {
      name: "department",
      label: "Bộ phận xử lý",
      options: data.departments.map((row) => ({
        id: row.ticket__handling_group_id,
        name: row.ticket__handling_group__name,
      })),
    },
    { name: "status", label: "Trạng thái", options: statusColumns(data) },
  ] as const;
  return (
    <form
      className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4"
      onSubmit={(event) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        onFilter({
          ...Object.fromEntries(
            fields.map(({ name }) => [name, String(values.get(name) ?? "")]),
          ),
          search: String(values.get("search") ?? "").trim(),
          page: undefined,
        });
      }}
    >
      <label className="grid gap-1 text-sm">
        {t("reports", "Mã hoặc tiêu đề")}
        <Input name="search" defaultValue={filters.search} maxLength={200} />
      </label>
      {fields.map(({ name, label, options }) => (
        <label key={name} className="grid gap-1 text-sm">
          {t("reports", label)}
          <select
            className="h-9 min-w-0 rounded-md border bg-background px-2"
            name={name}
            defaultValue={filters[name]}
          >
            <option value="">{t("reports", "Tất cả")}</option>
            {options.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
      ))}
      <div className="flex flex-wrap gap-2 sm:col-span-2 xl:col-span-4">
        <Button type="submit" disabled={busy}>
          {t("reports", "Lọc")}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={(event) => {
            event.currentTarget.form?.reset();
            onFilter({
              team_employee: undefined,
              department: undefined,
              status: undefined,
              search: undefined,
              page: undefined,
            });
          }}
        >
          {t("reports", "Xóa lọc")}
        </Button>
      </div>
    </form>
  );
}

function displayDueDate(value?: string | null) {
  const date = value ? parseISO(value) : null;
  return date && isValid(date) ? format(date, "dd/MM/yyyy") : "—";
}

function AssignmentDetails({
  data,
  filters,
  busy,
  onFilter,
}: Readonly<{
  data: ReportWorkload;
  filters: DetailFilters;
  busy: boolean;
  onFilter: UpdateFilters;
}>) {
  const page = Number(filters.page);
  const pages = Math.max(1, Math.ceil(data.count / pageSize));
  const label = t("reports", "Chi tiết yêu cầu theo nhân viên");
  return (
    <Card className="gap-3 p-4">
      <h2 className="font-semibold">{label}</h2>
      <DetailsForm
        key={JSON.stringify([
          filters.team_employee,
          filters.department,
          filters.status,
          filters.search,
        ])}
        data={data}
        filters={filters}
        busy={busy}
        onFilter={onFilter}
      />
      <Table scrollRegionLabel={label} aria-busy={busy}>
        <TableHeader>
          <TableRow>
            {[
              "STT",
              "Nhân viên",
              "Mã yêu cầu",
              "Tiêu đề",
              "Bộ phận xử lý",
              "Trạng thái xử lý",
              "Hạn xử lý",
            ].map((title) => (
              <TableHead key={title} className="whitespace-nowrap">
                {t("reports", title)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {busy
            ? null
            : data.results.map((row, index) => (
                <TableRow key={row.id}>
                  <TableCell>{(page - 1) * pageSize + index + 1}</TableCell>
                  <TableCell>
                    {employeeLabel(
                      row.user__username,
                      row.user__first_name,
                      row.user__last_name,
                    )}
                  </TableCell>
                  <TableCell>
                    <TicketLink
                      id={row.ticket_id}
                      code={row.ticket__ticket_code}
                    />
                  </TableCell>
                  <TableCell>{row.ticket__title}</TableCell>
                  <TableCell>
                    {row.ticket__handling_group__name || "—"}
                  </TableCell>
                  <TableCell>
                    {row.report_status_name ||
                      t("reports", "Không rõ trạng thái")}
                  </TableCell>
                  <TableCell>{displayDueDate(row.ticket__duedate)}</TableCell>
                </TableRow>
              ))}
        </TableBody>
      </Table>
      {!busy && !data.results.length && (
        <p role="status" className="text-sm text-muted-foreground">
          {t("reports", "Không có yêu cầu phù hợp với bộ lọc.")}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span>
          {t("reports", "Tổng cộng: {0} lượt phân công", [data.count])}
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || page <= 1}
            onClick={() =>
              onFilter({ page: page > 2 ? String(page - 1) : undefined })
            }
          >
            {t("common", "Trang trước")}
          </Button>
          <span>
            {page} / {pages}
          </span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy || page >= pages}
            onClick={() => onFilter({ page: String(page + 1) })}
          >
            {t("common", "Trang sau")}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function TeamReportResults(
  props: Readonly<{
    data: ReportWorkload;
    filters: DetailFilters;
    busy: boolean;
    onFilter: UpdateFilters;
  }>,
) {
  return (
    <>
      <TeamMetrics data={props.data} />
      <TeamEmployeeSummary data={props.data} />
      <AssignmentDetails {...props} />
    </>
  );
}
