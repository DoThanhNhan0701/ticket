import { lazy, Suspense, useState } from "react";
import { t, useLocale } from "@/i18n";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ExternalLink } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { LoadingState } from "@/components/loading-state";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button-variants";
import {
  loadManualPdfUrl,
  MANUAL_PDF_ENDPOINT,
} from "@/features/help/api/manual-pdf-api";

const ManualPdfViewer = lazy(() =>
  import("@/features/help/components/manual-pdf-viewer").then((module) => ({
    default: module.ManualPdfViewer,
  })),
);

export function UserGuidePage() {
  useLocale();
  const [pdfError, setPdfError] = useState(false);
  const manual = useQuery({
    queryKey: ["user-guide-pdf", MANUAL_PDF_ENDPOINT],
    queryFn: ({ signal }) => loadManualPdfUrl(signal),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
  const hasError = manual.isError || pdfError;
  const pdfUrl = hasError ? undefined : manual.data;
  const fileAction = t("help", "Mở tệp PDF");
  const loading = (
    <LoadingState message={t("help", "Đang tải tài liệu hướng dẫn…")} />
  );

  return (
    <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col gap-2 sm:gap-3">
      <PageHeader
        title={t("help", "Hướng dẫn sử dụng")}
        description={t("help", "Tra cứu hướng dẫn sử dụng Rainscales Ticket")}
        icon={BookOpen}
        actions={
          pdfUrl && (
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={fileAction}
              aria-label={fileAction}
              className={buttonVariants({
                variant: "outline",
                className: "max-sm:size-8 max-sm:px-0",
              })}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{fileAction}</span>
            </a>
          )
        }
      />
      {(manual.isPending || (manual.isFetching && hasError)) && loading}
      {hasError && !manual.isFetching && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border p-4">
          <p role="alert" className="text-sm">
            {t("help", "Không đọc được tài liệu hướng dẫn. Vui lòng thử lại.")}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await manual.refetch();
              setPdfError(false);
            }}
          >
            {t("help", "Thử lại")}
          </Button>
        </div>
      )}
      {pdfUrl && (
        <Suspense fallback={loading}>
          <ManualPdfViewer
            key={pdfUrl}
            url={pdfUrl}
            onError={() => setPdfError(true)}
          />
        </Suspense>
      )}
    </div>
  );
}
