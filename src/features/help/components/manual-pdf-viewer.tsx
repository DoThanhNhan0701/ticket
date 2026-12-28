import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { useQuery } from "@tanstack/react-query";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { LoadingState } from "@/components/loading-state";
import { t } from "@/i18n";
import { loadManualPdf } from "../api/manual-pdf-api";
import { useAuthContext } from "@/features/auth/hooks/use-auth-context";

const workerUrl = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
);
workerUrl.searchParams.set("v", `${pdfjs.version}-esm`);
pdfjs.GlobalWorkerOptions.workerSrc = workerUrl.href;

export function ManualPdfViewer({
  url,
  onError,
}: Readonly<{ url: string; onError: () => void }>) {
  const { userId } = useAuthContext();
  const file = useQuery({
    queryKey: ["user-guide-file", userId, url],
    queryFn: ({ signal }) => loadManualPdf(url, signal),
    retry: false,
    gcTime: 0,
  });
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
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

  useEffect(() => {
    if (file.isError) onError();
  }, [file.isError, onError]);

  const loading = (
    <LoadingState message={t("help", "Đang tải tài liệu hướng dẫn…")} />
  );

  return (
    <section
      aria-label={t("help", "Tài liệu hướng dẫn PDF")}
      className="min-w-0"
    >
      <div
        ref={container}
        className="overflow-hidden rounded-lg border bg-muted p-2"
      >
        <Document
          file={file.data}
          className="flex flex-col items-center gap-3"
          onLoadSuccess={({ numPages }) => setPages(numPages)}
          onLoadError={onError}
          onPassword={onError}
          noData={loading}
          loading={loading}
        >
          {width > 0 &&
            Array.from({ length: pages }, (_, index) => (
              <Page
                key={index + 1}
                pageNumber={index + 1}
                width={Math.min(width, 1000)}
                loading={loading}
                onLoadError={onError}
                onRenderError={onError}
              />
            ))}
        </Document>
      </div>
    </section>
  );
}
