import { t, useLocale } from "@/i18n";
import { ErrorToast } from "@/components/error-toast";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import { CalendarDays, Pencil, Save, X } from "lucide-react";
import { localizedToast as toast } from "@/i18n/toast";
import { Button } from "@/components/ui/button";
import { AsyncButton } from "@/components/ui/async-button";
import { DatePickerField } from "@/components/form/date-picker-field";
import { formatDataDate } from "@/components/data-management";
import { updateTicketDueDate } from "../api/request-detail-api";
import { parseRequestDate } from "../utils/request-detail-data";
import type { RequestDetailData } from "../schemas/request-detail-schema";

export function TicketDueDate({
  ticket,
  onSaved,
}: Readonly<{
  ticket: RequestDetailData;
  onSaved: () => Promise<unknown>;
}>) {
  useLocale();
  const [editing, setEditing] = useState(false);
  const form = useForm({ defaultValues: { duedate: ticket.duedate } });
  const { isDirty } = form.formState;
  useEffect(() => {
    // A cached ticket can refresh after the editor opens. Keep untouched inputs
    // current without replacing a date the user is already editing.
    if (!isDirty) form.reset({ duedate: ticket.duedate });
  }, [ticket.duedate, form, isDirty]);
  const previous = parseRequestDate(ticket.duedate);
  const mutation = useMutation({
    mutationFn: ({ duedate }: { duedate: string }) =>
      updateTicketDueDate(ticket.id, duedate, ticket.duedate),
    onSuccess: async () => {
      try {
        await onSaved();
      } catch {
        toast.error(
          t(
            "request-detail",
            "Đã lưu ngày mong muốn. Vui lòng tải lại yêu cầu.",
          ),
        );
      }
      setEditing(false);
      toast.success(t("request-detail", "Đã cập nhật ngày mong muốn."));
    },
  });
  const editable = [1, 2, 3, 6].includes(ticket.ticket_status);
  if (editing && editable)
    return (
      <form
        className="min-w-0 space-y-2"
        noValidate
        onSubmit={form.handleSubmit((values) => {
          if (!mutation.isPending) mutation.mutate(values);
        })}
      >
        <DatePickerField
          control={form.control}
          name="duedate"
          id="ticket-due-date"
          label={t("request-detail", "Ngày mong muốn")}
          className="[&>[data-slot=field-label]]:font-medium [&>[data-slot=field-label]]:leading-5"
          required
          disabled={mutation.isPending}
          endYear={new Date().getFullYear() + 10}
          isDateDisabled={(date) => Boolean(previous && date <= previous)}
          disabledDateMessage={t(
            "request-detail",
            "Ngày mong muốn mới phải sau ngày mong muốn hiện tại.",
          )}
          inputActions={
            <>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                aria-label={t("request-detail", "Hủy đổi ngày")}
                title={t("request-detail", "Hủy đổi ngày")}
                disabled={mutation.isPending}
                onClick={() => setEditing(false)}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
              <AsyncButton
                type="submit"
                size="icon"
                className="size-8"
                aria-label={t("request-detail", "Lưu ngày mong muốn")}
                title={t("request-detail", "Lưu ngày mong muốn")}
                loading={mutation.isPending}
                icon={<Save className="size-4" aria-hidden="true" />}
              >
                <span className="sr-only">
                  {t("request-detail", "Lưu ngày mong muốn")}
                </span>
              </AsyncButton>
            </>
          }
        />
        {mutation.isError && <ErrorToast message={mutation.error.message} />}
      </form>
    );
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="grid min-w-0 flex-1 grid-cols-[min(42%,9rem)_minmax(0,1fr)] items-start gap-2">
        <p className="flex min-w-0 items-start gap-1.5 rounded-md bg-muted px-1.5 py-0.5 text-xs leading-4 font-semibold text-foreground wrap-anywhere">
          <CalendarDays className="mt-px size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          {t("request-detail", "Ngày mong muốn")}
        </p>
        <div className="flex min-h-7 min-w-0 items-center rounded-md border border-input bg-card px-2 py-1 text-sm leading-4">
          <span
            aria-label={t("request-detail", "Ngày mong muốn")}
            className="min-w-0 flex-1 wrap-anywhere"
          >
            {formatDataDate(ticket.duedate)}
          </span>
        </div>
      </div>
      {editable && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t("request-detail", "Đổi ngày mong muốn")}
          title={t("request-detail", "Đổi ngày mong muốn")}
          disabled={mutation.isPending}
          className="size-7 shrink-0 text-muted-foreground"
          onClick={() => {
            form.reset({ duedate: ticket.duedate });
            mutation.reset();
            setEditing(true);
          }}
        >
          <Pencil className="size-4" aria-hidden="true" />
        </Button>
      )}
    </div>
  );
}
