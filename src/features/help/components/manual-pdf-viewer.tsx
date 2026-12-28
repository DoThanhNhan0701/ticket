import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/loading-state";
import { t } from "@/i18n";

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

export function ManualPdfViewer({
  url,
  onError,
}: Readonly<{ url: string; onError: () => void }>) {
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const loading = (
    <LoadingState message={t("help", "Đang tải tài liệu hướng dẫn…")} />
  );

  return (
    <section
      aria-label={t("help", "Tài liệu hướng dẫn PDF")}
      className="min-w-0"
    >
      {pages > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            {t("common", "Trang trước")}
          </Button>
          <span aria-live="polite" className="text-sm tabular-nums">
            {page} / {pages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => setPage((current) => current + 1)}
          >
            {t("common", "Trang sau")}
          </Button>
        </div>
      )}
      <div
        ref={container}
        className="overflow-hidden rounded-lg border bg-muted p-2"
      >
        <Document
          file={url}
          className="flex justify-center"
          onLoadSuccess={({ numPages }) => setPages(numPages)}
          onLoadError={onError}
          onPassword={onError}
          loading={loading}
        >
          {width > 0 && (
            <Page
              pageNumber={page}
              width={Math.min(width, 1000)}
              loading={loading}
              onLoadError={onError}
              onRenderError={onError}
            />
          )}
        </Document>
      </div>
    </section>
  );
}
