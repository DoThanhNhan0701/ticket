// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { UserGuidePage } from "@/pages/help";

const { loadManualPdfUrl } = vi.hoisted(() => ({
  loadManualPdfUrl: vi.fn(),
}));

vi.mock("@/features/help/api/manual-pdf-api", () => ({ loadManualPdfUrl }));
vi.mock("@/features/help/components/manual-pdf-viewer", () => ({
  ManualPdfViewer: ({
    url,
    onReady,
  }: {
    url: string;
    onReady: (url: string) => void;
  }) => (
    <button type="button" onClick={() => onReady(url)}>
      PDF page
    </button>
  ),
}));

it("keeps the same loading indicator until the first PDF page is rendered", async () => {
  loadManualPdfUrl.mockResolvedValue("https://example.com/guide.pdf");
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UserGuidePage />
    </QueryClientProvider>,
  );

  const loading = screen.getByRole("status");
  const page = await screen.findByText("PDF page");
  expect(screen.getByRole("status")).toBe(loading);
  expect(page.closest(".invisible")).not.toBeNull();

  fireEvent.click(page);
  expect(screen.queryByRole("status")).toBeNull();
  expect(page.closest(".invisible")).toBeNull();
});
