import { APP_ROUTES } from "@/constants/routes";
import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ForbiddenPage } from "@/pages/forbidden";
import { useAuthContext } from "@/features/auth/hooks/use-auth-context";
import { LoadingScreen } from "@/components/loading-screen";
import { WorkspaceSkeleton } from "@/components/workspace-skeleton";
import { AppErrorBoundary } from "@/components/app-error-boundary";
import { PrivateLayout } from "@/app/layouts/private-layout";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { PublicLayout } from "./layouts/public-layout";
import { workspacePages, getDefaultWorkspacePath } from "./navigation";
import { LegacyPageRedirect } from "./legacy-page-redirect";
import { getTicketId } from "@/lib/ticket-links";

const LoginPage = lazy(() =>
  import("@/pages/login").then((m) => ({ default: m.LoginPage })),
);
const loadWorkspacePage = () =>
  import("@/pages/workspace").then((m) => ({ default: m.WorkspacePage }));
const WorkspacePage = lazy(loadWorkspacePage);
const RequestDetail = lazy(() =>
  import("@/features/requests/components/request-detail").then((m) => ({
    default: m.RequestDetail,
  })),
);
const UserGuidePage = lazy(() =>
  import("@/pages/help").then((m) => ({ default: m.UserGuidePage })),
);

export default function App() {
  const auth = useAuthContext();
  const location = useLocation();
  useEffect(() => {
    if (
      auth.token &&
      auth.isInitializing &&
      ![APP_ROUTES.login, APP_ROUTES.forbidden, APP_ROUTES.help].some(
        (path) => path === location.pathname,
      )
    ) {
      // Download the landing page while fresh permissions are checked. Page data
      // and permission-dependent UI still wait for authentication to finish.
      void loadWorkspacePage().catch(() => undefined);
    }
  }, [auth.token, auth.isInitializing, location.pathname]);
  if (auth.accessDenied && location.pathname !== APP_ROUTES.forbidden)
    return (
      <Navigate
        to={APP_ROUTES.forbidden}
        state={{ ticketID: getTicketId(location.pathname) }}
        replace
      />
    );
  const homeRedirect = (
    <>
      {!auth.isInitializing && (
        <Navigate to={getDefaultWorkspacePath(auth.permissions)} replace />
      )}
      {location.pathname === APP_ROUTES.root ? (
        <WorkspaceSkeleton />
      ) : (
        <LoadingScreen />
      )}
    </>
  );

  return (
    <AppErrorBoundary>
      <Suspense fallback={<LoadingScreen />}>
        <TooltipProvider>
          <Routes>
            <Route path={APP_ROUTES.forbidden} element={<ForbiddenPage />} />
            <Route element={<PublicLayout />}>
              <Route
                path={APP_ROUTES.login}
                element={
                  <LoginPage
                    onLogin={auth.login}
                    isLoading={auth.isLoading}
                    error={auth.error}
                    setError={auth.setError}
                  />
                }
              />
            </Route>

            <Route element={<PrivateLayout />}>
              <Route path={APP_ROUTES.root} element={homeRedirect} />
              <Route path={APP_ROUTES.help} element={<UserGuidePage />} />
              {/* The authenticated detail API authorizes access to each ticket. */}
              <Route
                path={APP_ROUTES.requests.detail}
                element={<RequestDetail key={auth.userId} />}
              />
              <Route
                path={APP_ROUTES.legacy.ticketDetail}
                element={<LegacyPageRedirect to={APP_ROUTES.requests.detail} />}
              />
              {workspacePages.map((page) => (
                <Route
                  key={page.path}
                  path={page.path}
                  element={<WorkspacePage page={page} />}
                />
              ))}
              {workspacePages.flatMap((page) =>
                (page.legacyPaths ?? []).map((path) => (
                  <Route
                    key={path}
                    path={path}
                    element={<LegacyPageRedirect to={page.path} />}
                  />
                )),
              )}
            </Route>

            <Route path={APP_ROUTES.notFound} element={homeRedirect} />
          </Routes>
          <Toaster
            position="top-right"
            offset={{ top: "calc(4rem + 12px + env(safe-area-inset-top))" }}
            mobileOffset={{
              top: "calc(4rem + 12px + env(safe-area-inset-top))",
            }}
            closeButton
          />
        </TooltipProvider>
      </Suspense>
    </AppErrorBoundary>
  );
}
