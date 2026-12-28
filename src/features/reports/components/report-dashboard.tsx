import { Tabs } from "@base-ui/react/tabs";
import { t, useLocale } from "@/i18n";
import { useReportLocation } from "../utils/report-location";
import { ReportsPage } from "./reports-page";
import { WorkloadReport } from "./workload-report";

const tabs = [
  ["handling-group", "Bộ phận xử lý"],
  ["employee", "Nhân viên"],
  ["team-workload", "Báo cáo theo team"],
] as const;

export function ReportDashboard() {
  useLocale();
  const { params, update } = useReportLocation();
  const tab =
    tabs.find(([value]) => value === params.get("tab"))?.[0] ??
    "handling-group";
  return (
    <Tabs.Root
      value={tab}
      onValueChange={(value) => update({ tab: String(value) })}
      className="min-w-0 w-full"
    >
      <Tabs.List
        aria-label={t("reports", "Báo cáo")}
        className="mb-4 flex flex-wrap gap-1 rounded-xl border bg-card p-1"
      >
        {tabs.map(([value, label]) => (
          <Tabs.Tab
            key={value}
            value={value}
            className="flex-1 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted data-[active]:bg-primary data-[active]:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t("reports", label)}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      <Tabs.Panel value="handling-group">
        <ReportsPage />
      </Tabs.Panel>
      <Tabs.Panel value="employee">
        <WorkloadReport kind="employee" />
      </Tabs.Panel>
      <Tabs.Panel value="team-workload">
        <WorkloadReport kind="team" />
      </Tabs.Panel>
    </Tabs.Root>
  );
}
