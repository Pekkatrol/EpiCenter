import { lazy, Suspense, type ComponentType } from "react";
import { createBrowserRouter, Outlet, ScrollRestoration, type RouteObject } from "react-router-dom";
import { ADMIN_MODULES } from "@/app/admin-modules";
import { AdminLayout, RequirePermission } from "@/layouts/AdminLayout";
import { PublicLayout } from "@/layouts/PublicLayout";

const page = (load: () => Promise<{ default: ComponentType }>) => {
  const Page = lazy(load);
  return <Page />;
};
const notFound: RouteObject = { path: "*", element: page(() => import("@/features/public/NotFoundPage")) };

const adminRoutes = ADMIN_MODULES.flatMap(({ modules }) =>
  modules.flatMap(({ path, permission, page: Page, children = [] }): RouteObject[] => [
    { path, element: <RequirePermission permission={permission}><Page /></RequirePermission> },
    ...children.map((child) => ({
      path: `${path}/${child.path}`,
      element: <RequirePermission permission={permission}><child.page /></RequirePermission>,
    })),
  ]),
);

export const router = createBrowserRouter([
  {
    element: <Suspense><Outlet /><ScrollRestoration /></Suspense>,
    errorElement: <p className="p-10 text-center">Quelque chose a cassé. <a className="underline" href="/">Recharger le site</a></p>,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: page(() => import("@/features/public/HomePage")) },
          { path: "evenements", element: page(() => import("@/features/public/EventsPage")) },
          { path: "evenements/:id", element: page(() => import("@/features/public/EventPage")) },
          { path: "equipe", element: page(() => import("@/features/public/TeamPage")) },
          { path: "comptes-rendus", element: page(() => import("@/features/public/PublicMemosPage")) },
          { path: "contact", element: page(() => import("@/features/public/ContactPage")) },
          notFound,
        ],
      },
      { path: "connexion", element: page(() => import("@/features/auth/LoginPage")) },
      { path: "activation", element: page(() => import("@/features/auth/ActivationPage")) },
      { path: "admin", element: <AdminLayout />, children: [...adminRoutes, notFound] },
    ],
  },
]);
