import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { getRequest, postRequest } from "@/lib/api/client";
import { validTicketId } from "@/lib/ticket-links";
import { format } from "date-fns";
import { parseRequestDate } from "../utils/request-detail-data";
import { assertTicketSaved } from "./ticket-response";
import {
  requestDetailSchema,
  ticketHistorySchema,
} from "../schemas/request-detail-schema";

export { validTicketId };

export async function getRequestDetail(id: string, signal?: AbortSignal) {
  if (!validTicketId(id)) throw new Error("Mã yêu cầu không hợp lệ.");
  const response = await getRequest<unknown>(API_ENDPOINTS.tickets.detail(id), {
    signal,
    redirectOnAccessDenied: false,
  });
  const parsed = requestDetailSchema.safeParse(response);
  if (!parsed.success)
    throw new Error("Dữ liệu chi tiết yêu cầu không hợp lệ. Vui lòng tải lại.");
  return parsed.data;
}
export async function getTicketHistory(id: number, signal?: AbortSignal) {
  return ticketHistorySchema.parse(
    await getRequest(API_ENDPOINTS.tickets.history, {
      params: { ticket_id: String(id) },
      signal,
    }),
  );
}
export async function updateTicketDueDate(
  id: number,
  value: string,
  previous: string,
) {
  const date = parseRequestDate(value);
  const oldDate = parseRequestDate(previous);
  if (!date || (oldDate && date <= oldDate))
    throw new Error("Ngày mong muốn mới phải sau ngày mong muốn hiện tại.");
  assertTicketSaved(
    await postRequest(API_ENDPOINTS.tickets.updateDueDate, {
      body: { ticket_id: id, duedate: format(date, "yyyy-MM-dd") },
    }),
  );
}
export { addTicketComment } from "./ticket-discussion-api";
export async function updateTicketSection(
  id: number,
  header: unknown,
  data: readonly Record<string, unknown>[],
) {
  assertTicketSaved(
    await postRequest(API_ENDPOINTS.tickets.editItem, {
      body: {
        ticket_id: id,
        formDataTicket: { dataform: { header: [header], data } },
      },
    }),
  );
}
