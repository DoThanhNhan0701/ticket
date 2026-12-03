import { t, useLocale } from "@/i18n";
import { useId, type ReactNode } from "react";
import {
  Building2,
  CalendarCheck,
  CalendarPlus,
  ChevronDown,
  FileText,
  FileType,
  MapPin,
  MessageSquare,
  Network,
  NotebookPen,
  Paperclip,
  UserCheck,
  UserPlus,
  UserRound,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { formatDataDate } from "@/components/data-management";
import { cn } from "@/lib/utils";
import type { RequestDetailData } from "../schemas/request-detail-schema";
import { ticketFileUrl } from "../utils/ticket-detail";
import { TicketAttachments } from "./ticket-attachments";
import { TicketDueDate } from "./ticket-due-date";

function GeneralSection({
  title,
  description,
  icon: Icon,
  badge,
  children,
  className,
}: Readonly<{
  title: string;
  description?: string;
  icon: LucideIcon;
  badge?: number;
  children: ReactNode;
  className?: string;
}>) {
  useLocale();
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "min-w-0 overflow-hidden rounded-lg border border-border bg-card shadow-sm",
        className,
      )}
    >
      <div className="flex items-center gap-2 border-b border-border px-2.5 py-1.5">
        <Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
          <h2
            id={id}
            className="flex items-center gap-1.5 text-[0.8125rem] leading-4 font-semibold"
          >
            {title}
            {badge !== undefined && (
              <span className="rounded-full bg-primary/10 px-1.5 py-0 text-[0.6875rem] text-primary tabular-nums">
                {badge}
              </span>
            )}
          </h2>
          {description && (
            <p
              title={description}
              className="truncate text-[0.6875rem] leading-3.5 text-muted-foreground"
            >
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="p-2">{children}</div>
    </section>
  );
}

function ReadField({
  label,
  value,
  icon: Icon,
}: Readonly<{ label: string; value: ReactNode; icon: LucideIcon }>) {
  useLocale();
  return (
    <div className="grid min-w-0 grid-cols-[min(42%,9rem)_minmax(0,1fr)] items-start gap-2">
      <dt className="flex min-w-0 items-start gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-xs leading-4 font-semibold text-foreground wrap-anywhere">
        <Icon className="mt-px size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        {label}
      </dt>
      <dd
        aria-label={label}
        className="min-h-7 min-w-0 rounded-md border border-input bg-card px-2 py-1 text-sm leading-4 whitespace-pre-wrap wrap-anywhere"
      >
        {value}
      </dd>
    </div>
  );
}

export function TicketGeneral({
  ticket,
  onSaved,
}: Readonly<{ ticket: RequestDetailData; onSaved: () => Promise<unknown> }>) {
  useLocale();
  const manual = ticketFileUrl(ticket.ticket_type_att_file);
  const reasons = [
    [t("request-detail", "Lý do hủy"), ticket.lydohuyyeucau],
    [t("request-detail", "Lý do xử lý lại"), ticket.lydoxulylai],
    [t("request-detail", "Lý do không xử lý lại"), ticket.lydokhongxulylai],
    [
      t("request-detail", "Lý do thay đổi người xử lý"),
      ticket.lydothaydoinguoixuly,
    ],
  ].filter(([, value]) => value);
  return (
    <div className="grid min-w-0 grid-cols-1 items-stretch gap-1.5 xl:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] xl:grid-rows-[1fr_auto]">
      <GeneralSection
        title={t("request-detail", "Thông tin yêu cầu")}
        className="xl:col-start-1 xl:row-start-1"
        description={t("request-detail", "Thông tin cơ bản và đơn vị sử dụng")}
        icon={FileText}
      >
        <dl className="divide-y divide-border [&>div]:py-1">
          <ReadField
            label={t("request-detail", "Loại yêu cầu")}
            icon={FileType}
            value={ticket.ticket_type_name}
          />
          <ReadField
            label={t("request-detail", "Bộ phận xử lý")}
            icon={Wrench}
            value={ticket.handling_group_name}
          />
          <ReadField
            label={t("request-detail", "Bộ phận sử dụng")}
            icon={Network}
            value={ticket.bophansudung_name}
          />
          <ReadField
            label={t("request-detail", "Team sử dụng")}
            icon={UsersRound}
            value={ticket.list_name_team_use
              .map((team) => team.name)
              .join(", ")}
          />
          <ReadField
            label={t("request-detail", "Văn phòng")}
            icon={MapPin}
            value={ticket.vanphong_name}
          />
          <ReadField
            label={t("request-detail", "Công ty")}
            icon={Building2}
            value={ticket.customer_name}
          />
        </dl>
        {manual && (
          <a
            href={manual}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex text-sm text-primary underline-offset-4 hover:underline"
          >
            {t("request-detail", "Tài liệu hướng dẫn")}
          </a>
        )}
        <dl className="mt-2 space-y-1.5 border-t border-border pt-1.5">
          <ReadField
            label={t("request-detail", "Ghi chú")}
            icon={NotebookPen}
            value={ticket.description}
          />
          {reasons.map(([label, value]) => (
            <ReadField
              key={label}
              label={label}
              icon={MessageSquare}
              value={value}
            />
          ))}
        </dl>
      </GeneralSection>
      <GeneralSection
        title={t("request-detail", "Thông tin xử lý")}
        className="xl:col-start-2 xl:row-span-2 xl:row-start-1"
        description={t(
          "request-detail",
          "Người phụ trách, thời gian và trạng thái xử lý yêu cầu.",
        )}
        icon={UserRound}
      >
        <dl className="divide-y divide-border [&>div]:py-1">
          <ReadField
            label={t("request-detail", "Người phê duyệt")}
            icon={UserCheck}
            value={ticket.approve_user_name}
          />
          <ReadField
            label={t("request-detail", "Người xử lý")}
            icon={UsersRound}
            value={
              ticket.list_user_received.length > 0 ? (
                <details className="group/handlers">
                  <summary className="flex min-h-5 cursor-pointer list-none items-center justify-between gap-2 rounded-md text-sm outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                    <span>
                      {t("request-detail", "{0} người xử lý", [
                        ticket.list_user_received.length,
                      ])}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className="size-4 shrink-0 text-muted-foreground group-open/handlers:rotate-180"
                    />
                  </summary>
                  <ul
                    aria-label={t("request-detail", "Tình trạng xử lý")}
                    className="space-y-3 pt-3"
                  >
                    {ticket.list_user_received.map((user, index) => (
                      <li
                        key={user.user_id ?? index}
                        className="flex min-w-0 items-center gap-2.5"
                      >
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                        >
                          {user.username
                            .trim()
                            .split(/\s+/)
                            .map((part) => part[0])
                            .slice(-2)
                            .join("")
                            .toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="wrap-anywhere">{user.username}</p>
                          {user.status && (
                            <p className="mt-0.5 text-xs font-normal text-muted-foreground">
                              {t("statuses", user.status)}
                            </p>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                ""
              )
            }
          />
          <ReadField
            label={t("request-detail", "Người tạo")}
            icon={UserPlus}
            value={ticket.username_create}
          />
          <ReadField
            label={t("request-detail", "Ngày tạo")}
            icon={CalendarPlus}
            value={formatDataDate(ticket.created)}
          />
          <div>
            <dt className="sr-only">{t("request-detail", "Ngày mong muốn")}</dt>
            <dd>
              <TicketDueDate ticket={ticket} onSaved={onSaved} />
            </dd>
          </div>
          <ReadField
            label={t("request-detail", "Ngày phê duyệt")}
            icon={CalendarCheck}
            value={formatDataDate(
              ticket.ticket_ngaypheduyet || ticket.approve_date,
            )}
          />
        </dl>
      </GeneralSection>
      <GeneralSection
        title={t("request-detail", "Tệp đính kèm")}
        className="xl:col-start-1 xl:row-start-2"
        icon={Paperclip}
        badge={Object.keys(ticket.attachment_files).length}
      >
        <TicketAttachments ticket={ticket} onSaved={onSaved} />
      </GeneralSection>
    </div>
  );
}
