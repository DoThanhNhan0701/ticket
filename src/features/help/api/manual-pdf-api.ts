import { getUserPermissionRequest } from "@/features/auth/api/auth-api";

export const MANUAL_PDF_ENDPOINT =
  "https://ticket-api.aiminds.io.vn/api/download-file-manual/";

const PRODUCTION_MANUAL_URL =
  "https://ticket.rainscales.com.vn/media/manual_v101.pdf";

export async function loadManualPdfUrl(signal?: AbortSignal): Promise<string> {
  signal?.throwIfAborted();
  if (import.meta.env.MODE === "production") return PRODUCTION_MANUAL_URL;

  const response = await fetch(MANUAL_PDF_ENDPOINT, { signal });
  if (!response.ok) throw new Error("Unable to load the manual URL.");

  const { path_file } = await response.json();
  if (typeof path_file !== "string" || !path_file.trim()) {
    throw new Error("The manual URL is missing.");
  }

  const url = new URL(path_file, new URL(PRODUCTION_MANUAL_URL).origin);
  if (url.protocol !== "https:") throw new Error("Invalid manual URL.");
  return url.href;
}

export async function loadManualPdf(
  url: string,
  signal: AbortSignal,
): Promise<Blob> {
  const request = () => fetch(url, { cache: "no-store", signal });
  let response = await request();
  const needsSession = (response: Response) =>
    response.status === 401 ||
    response.status === 403 ||
    response.headers.get("content-type")?.includes("text/html");

  if (
    new URL(url).origin === window.location.origin &&
    needsSession(response)
  ) {
    await getUserPermissionRequest();
    signal.throwIfAborted();
    response = await request();
  }

  if (!response.ok) throw new Error("Unable to load the manual PDF.");
  const file = await response.blob();
  if ((await file.slice(0, 5).text()) !== "%PDF-")
    throw new Error("The manual response was not a PDF.");
  return file;
}
