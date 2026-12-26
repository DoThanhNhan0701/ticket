import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { LoadingScreen } from "@/components/loading-screen";
import { getHomepageTicketUrl } from "@/lib/ticket-links";

export function HomepageRedirect() {
  const location = useLocation();
  const href =
    getHomepageTicketUrl(location)?.href ?? import.meta.env.VITE_HOMEPAGE_URL;
  useEffect(() => {
    window.location.replace(href);
  }, [href]);

  return <LoadingScreen />;
}
