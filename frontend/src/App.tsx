import { lazy, Suspense } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  RouterProvider,
  useRouteError,
  useLocation,
} from "react-router-dom";

import ProtectedRoute from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import { getHomeRedirect } from "@/lib/authRouting";
import { getPreferences } from "@/lib/preferences";
const Login = lazy(() => import("@/pages/Login"));
const Register = lazy(() => import("@/pages/Register"));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Transactions = lazy(() => import("@/pages/Transactions"));
const Analytics = lazy(() => import("@/pages/Analytics"));
const Profile = lazy(() => import("@/pages/Profile"));
const Budgets = lazy(() => import("@/pages/Budgets"));
const Recurring = lazy(() => import("@/pages/Recurring"));
function RouteError() {
  const error = useRouteError();
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="text-center">
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="text-muted-foreground mt-2">
          {error instanceof Error ? error.message : "Page could not be loaded."}
        </p>
        <Button
          className="mt-4"
          variant="outline"
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </div>
    </main>
  );
}
function PublicOnly() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading)
    return (
      <div className="grid min-h-svh place-items-center">
        <Skeleton className="h-48 w-96" />
      </div>
    );
  if (!isAuthenticated) return <Outlet />;
  const requested = new URLSearchParams(location.search).get("redirect");
  const target = requested?.startsWith("/")
    ? requested
    : getPreferences().defaultPage === "transactions"
      ? "/transactions"
      : "/dashboard";
  return <Navigate to={target} replace />;
}
function RootRedirect() {
  const { isAuthenticated, loading } = useAuth();
  if (loading)
    return (
      <div className="grid min-h-svh place-items-center">
        <Skeleton className="h-8 w-48" />
      </div>
    );
  const redirect =
    isAuthenticated && getPreferences().defaultPage === "transactions"
      ? "/transactions"
      : getHomeRedirect(isAuthenticated);
  return <Navigate to={redirect} replace />;
}
const router = createBrowserRouter([
  { path: "/", element: <RootRedirect />, errorElement: <RouteError /> },
  {
    element: <PublicOnly />,
    errorElement: <RouteError />,
    children: [
      { path: "/login", element: <Login /> },
      { path: "/register", element: <Register /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    errorElement: <RouteError />,
    children: [
      { path: "/dashboard", element: <Dashboard /> },
      { path: "/transactions", element: <Transactions /> },
      {
        path: "/add-transaction",
        element: <Navigate to="/transactions?new=1" replace />,
      },
      { path: "/analytics", element: <Analytics /> },
      { path: "/budgets", element: <Budgets /> },
      { path: "/recurring", element: <Recurring /> },
      { path: "/profile", element: <Profile /> },
    ],
  },
  { path: "*", element: <RouteError /> },
]);
export default function App() {
  return (
    <Suspense
      fallback={
        <div className="grid min-h-svh place-items-center">
          <Skeleton className="h-8 w-48" />
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  );
}
