export const MANUAL_PDF_ENDPOINT =
  "https://ticket-api.aiminds.io.vn/api/download-file-manual/";

const MANUAL_FILE_ORIGIN = "https://ticket.rainscales.com.vn";

export async function loadManualPdfUrl(signal?: AbortSignal): Promise<string> {
  const response = await fetch(MANUAL_PDF_ENDPOINT, { signal });
  if (!response.ok) throw new Error("Unable to load the manual URL.");

  const { path_file } = await response.json();
  if (typeof path_file !== "string" || !path_file.trim()) {
    throw new Error("The manual URL is missing.");
  }

  const url = new URL(path_file, MANUAL_FILE_ORIGIN);
  if (url.protocol !== "https:") throw new Error("Invalid manual URL.");
  return url.href;
}
