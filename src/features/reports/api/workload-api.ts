import { z } from "zod";
import { getRequest } from "@/lib/api/client";
import { API_ENDPOINTS } from "@/lib/api/endpoints";
import { parseApiResponse } from "@/lib/api/response-schema";
import { parseSpreadsheet } from "@/lib/api/spreadsheet";
import { reportResponseSchema } from "../schemas/reports-schema";
import {
  employeesSchema,
  teamsSchema,
  workloadSchema,
} from "../schemas/workload-schema";

const endpoints = API_ENDPOINTS.reports;
const accountTeamSchema = z.object({
  id: z.number().int(),
  team: z.number().int().positive().nullable(),
});

async function getAccountTeam(userId: number, signal: AbortSignal) {
  const account = parseApiResponse(
    accountTeamSchema,
    await getRequest<unknown>(`${API_ENDPOINTS.settings.users}${userId}`, {
      signal,
    }),
    "Dữ liệu báo cáo không hợp lệ.",
  );
  return account.id === userId ? account.team : null;
}

export async function getReportSubjects(
  kind: "employee" | "team",
  signal: AbortSignal,
  teamScope: { userId: number | null; canViewAll: boolean },
) {
  if (kind === "employee") {
    const data = await getRequest<unknown>(endpoints.employees, { signal });
    return parseApiResponse(
      employeesSchema,
      data,
      "Dữ liệu báo cáo không hợp lệ.",
    ).map(({ id, username, first_name, last_name }) => ({
      value: String(id),
      label: employeeLabel(username, first_name, last_name),
      filenameLabel: employeeLabel(username, first_name, last_name),
    }));
  }
  const ownTeam =
    teamScope.canViewAll || teamScope.userId === null
      ? null
      : await getAccountTeam(teamScope.userId, signal);
  if (!teamScope.canViewAll && ownTeam === null) return [];
  const data = await getRequest<unknown>(endpoints.teamWorkload, { signal });
  return parseApiResponse(teamsSchema, data, "Dữ liệu báo cáo không hợp lệ.")
    .filter(({ team_id }) => teamScope.canViewAll || team_id === ownTeam)
    .map(({ team_id, team__name, member_count }) => ({
      value: String(team_id),
      label: `${team__name} (${member_count})`,
      filenameLabel: team__name,
    }));
}

export function employeeLabel(
  username: string,
  first?: string | null,
  last?: string | null,
) {
  const name = [last, first].filter(Boolean).join(" ");
  return name ? `${name} (${username})` : username;
}

export async function getEmployeeReport(
  params: Record<string, string>,
  signal: AbortSignal,
) {
  return parseApiResponse(
    reportResponseSchema,
    await getRequest<unknown>(endpoints.employees, { params, signal }),
    "Dữ liệu báo cáo không hợp lệ.",
  );
}

export async function getTeamReport(
  params: Record<string, string>,
  signal: AbortSignal,
) {
  return parseApiResponse(
    workloadSchema,
    await getRequest<unknown>(endpoints.teamWorkload, { params, signal }),
    "Dữ liệu báo cáo không hợp lệ.",
  );
}

export async function exportWorkload(
  kind: "employee" | "team",
  params: Record<string, string>,
) {
  return parseSpreadsheet(
    await getRequest<unknown>(
      kind === "employee"
        ? endpoints.exportEmployee
        : endpoints.exportTeamWorkload,
      { params, responseType: "blob" },
    ),
  );
}
