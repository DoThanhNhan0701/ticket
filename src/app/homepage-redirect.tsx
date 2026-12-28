import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { LoadingScreen } from "@/components/loading-screen";
import { getHomepageTicketUrl } from "@/lib/ticket-links";

export function HomepageRedirect({
  resumeTicket = true,
}: Readonly<{ resumeTicket?: boolean }>) {
  const location = useLocation();
  const href =
    (resumeTicket ? getHomepageTicketUrl(location)?.href : undefined) ??
    import.meta.env.VITE_HOMEPAGE_URL;
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return <LoadingScreen />;
}
