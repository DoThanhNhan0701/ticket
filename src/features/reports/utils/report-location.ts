import { useSearchParams } from "react-router-dom";
import { getDefaultReportFilters } from "./report-options";
import { reportDatesSchema } from "../schemas/workload-schema";

export function useReportLocation() {
  const [params, setParams] = useSearchParams();
  const saved = reportDatesSchema.safeParse({
    startdate: params.get("startdate"),
    enddate: params.get("enddate"),
  });
  const { startdate, enddate } = saved.success
    ? saved.data
    : getDefaultReportFilters("dashboard");
  const update = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (next.toString() !== params.toString())
      setParams(next, { replace: true });
  };
  return { params, update, dates: { startdate, enddate } };
}

export function readReportId(value: string | null, min = 1) {
  return value &&
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) >= min
    ? String(Number(value))
    : "";
}
