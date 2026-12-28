import { useLocale } from "@/i18n";
import { Suspense, useRef } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuthContext } from "@/features/auth/hooks/use-auth-context";
import { getTicketId, TICKET_SSO_PARAM } from "@/lib/ticket-links";
import { HomepageRedirect } from "../homepage-redirect";
import { AppSidebar, MobileSidebar } from "./app-sidebar";
import { useSidebarPreferences } from "./use-sidebar-preferences";
import { WorkspaceFrame } from "./workspace-frame";
import { WorkspaceHeader } from "./workspace-header";
import {
  WorkspaceSkeleton,
  WorkspaceSidebarSkeleton,
} from "@/components/workspace-skeleton";

export function PrivateLayout() {
  useLocale();
  const {
    collapsed: sidebarCollapsed,
    groups,
    toggleCollapsed,
    toggleGroup,
  } = useSidebarPreferences();
  const desktopToggleRef = useRef<HTMLButtonElement>(null);
  const { pathname, search, hash } = useLocation();
  const { token, isInitializing, signedOut } = useAuthContext();
  if (!isInitializing && !token)
    return <HomepageRedirect resumeTicket={!signedOut} />;
  if (!isInitializing && getTicketId(pathname)) {
    const params = new URLSearchParams(search);
    if (params.get(TICKET_SSO_PARAM) === "return") {
      params.delete(TICKET_SSO_PARAM);
      const remaining = params.toString();
      return (
        <Navigate
          to={{ pathname, search: remaining ? `?${remaining}` : "", hash }}
          replace
        />
      );
    }
  }

  return (
    <WorkspaceFrame
      sidebarCollapsed={sidebarCollapsed}
      busy={isInitializing}
      header={
        <WorkspaceHeader
          loading={isInitializing}
          mobileNavigation={
            <MobileSidebar
              desktopToggleRef={desktopToggleRef}
              groupsOpen={groups}
              onGroupToggle={toggleGroup}
            />
          }
        />
      }
      sidebar={
        isInitializing ? (
          <WorkspaceSidebarSkeleton collapsed={sidebarCollapsed} />
        ) : (
          <AppSidebar
            collapsed={sidebarCollapsed}
            collapseButtonRef={desktopToggleRef}
            onToggleCollapsed={toggleCollapsed}
            groupsOpen={groups}
            onGroupToggle={toggleGroup}
          />
        )
      }
    >
      {isInitializing ? (
        <WorkspaceSkeleton />
      ) : (
        <Suspense fallback={<WorkspaceSkeleton />}>
          <Outlet />
        </Suspense>
      )}
    </WorkspaceFrame>
  );
}
