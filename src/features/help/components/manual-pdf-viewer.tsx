import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { useQuery } from "@tanstack/react-query";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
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
  ready,
  onReady,
  onError,
}: Readonly<{
  url: string;
  ready: boolean;
  onReady: (url: string) => void;
  onError: () => void;
}>) {
  const { userId } = useAuthContext();
  const file = useQuery({
    queryKey: ["user-guide-file", userId, url],
    queryFn: ({ signal }) => loadManualPdf(url, signal),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });
  const container = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pages, setPages] = useState(0);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let measuredWidth = 0;
    let resizeTimer: number | undefined;
    const observer = new ResizeObserver(([entry]) => {
      const nextWidth = Math.floor(entry.contentRect.width);
      if (nextWidth <= 0 || nextWidth === measuredWidth) return;

      // React-PDF hides its canvases while redrawing at a new width.
      // Wait for the workspace resize to settle before redrawing.
      if (measuredWidth === 0) {
        setWidth(nextWidth);
      } else {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => setWidth(nextWidth), 150);
      }
      measuredWidth = nextWidth;
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      window.clearTimeout(resizeTimer);
    };
  }, []);

  useEffect(() => {
    if (file.isError) onError();
  }, [file.isError, onError]);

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
          noData={null}
          loading={null}
        >
          {width > 0 &&
            Array.from(
              { length: ready ? pages : Math.min(pages, 1) },
              (_, index) => (
                <Page
                  key={index + 1}
                  pageNumber={index + 1}
                  width={width}
                  loading={null}
                  onRenderSuccess={index === 0 ? () => onReady(url) : undefined}
                  onLoadError={onError}
                  onRenderError={onError}
                />
              ),
            )}
        </Document>
      </div>
    </section>
  );
}
