import { z } from "zod";
import { format } from "date-fns";
import { dateSchema } from "./reports-schema";

const id = z.number().int().positive();
const count = z.number().int().nonnegative();
const namePart = z.string().nullish();
const employee = z.object({
  id,
  username: z.string(),
  first_name: namePart,
  last_name: namePart,
});

export const employeesSchema = z.array(employee);
export const teamsSchema = z.array(
  z.object({
    team_id: id,
    team__name: z.string(),
    member_count: count,
  }),
);

export const workloadSchema = z.object({
  count,
  working_members: count,
  member_count: count,
  ticket_count: count,
  assignment_count: count,
  approved_count: count.default(0),
  approved_tickets: z
    .array(z.object({ id, ticket_code: z.string(), title: z.string() }))
    .default([]),
  statuses: z.array(z.object({ id: count, name: z.string() })),
  departments: z.array(
    z.object({
      ticket__handling_group_id: id,
      ticket__handling_group__name: z.string(),
    }),
  ),
  employee_counts: z.array(
    employee.extend({
      status_counts: z.record(z.string(), count),
      ticket_count: count,
    }),
  ),
  results: z.array(
    z.object({
      id,
      ticket_id: id,
      ticket__ticket_code: z.string(),
      ticket__title: z.string(),
      ticket__handling_group__name: namePart,
      ticket__duedate: namePart,
      report_status_name: namePart,
      user__username: z.string(),
      user__first_name: namePart,
      user__last_name: namePart,
    }),
  ),
});

export const reportDatesSchema = z
  .object({
    startdate: dateSchema,
    enddate: dateSchema,
  })
  .refine(({ startdate, enddate }) => startdate <= enddate, {
    path: ["enddate"],
    message: "Ngày kết thúc phải từ ngày bắt đầu trở đi.",
  })
  .refine(({ enddate }) => enddate <= format(new Date(), "yyyy-MM-dd"), {
    path: ["enddate"],
    message: "Ngày kết thúc không được sau hôm nay.",
  });

export const workloadFiltersSchema = reportDatesSchema.safeExtend({
  subject: z.string().regex(/^[1-9]\d*$/, "Vui lòng chọn đối tượng báo cáo."),
});

export type ReportDates = z.infer<typeof reportDatesSchema>;
export type WorkloadFilters = z.infer<typeof workloadFiltersSchema>;
export type ReportWorkload = z.infer<typeof workloadSchema>;
