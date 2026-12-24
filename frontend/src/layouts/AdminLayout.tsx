import type { Permission } from "@epicenter/backend/permissions";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Suspense, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { ADMIN_MODULES } from "@/app/admin-modules";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction } from "@/lib/query";
import { Empty, Loading, PageHeader } from "@/ui/layout";
import { ThemeToggle } from "@/ui/ThemeToggle";

const DOCKED_KEY = "sidebar-docked";

export function AdminLayout() {
  const { user, isPending, error } = useAuth();
  const location = useLocation();
  const [isDocked, setDocked] = useState(() => localStorage.getItem(DOCKED_KEY) !== "false");
  const [isOpen, setOpen] = useState(false);

  if (isPending) return null;
  if (error) return <Empty>{error.message}</Empty>;
  if (!user) return <Navigate to="/connexion" replace state={{ from: location.pathname }} />;

  function toggleDocked() {
    localStorage.setItem(DOCKED_KEY, String(!isDocked));
    setDocked(!isDocked);
  }
  const iconButton = "cursor-pointer rounded-lg p-2 hover:bg-white/15";
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-topbar px-4 text-topbar-foreground">
        <button type="button" className={`${iconButton} md:hidden`} aria-label="Menu" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)}><Menu size={20} /></button>
        <button type="button" className={`${iconButton} hidden md:block`} aria-label={isDocked ? "Replier le menu" : "Afficher le menu"} aria-expanded={isDocked} onClick={toggleDocked}>{isDocked ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}</button>
        <Link to="/admin" className="font-display text-xl">EpiCenter</Link>
        <div className="ml-auto flex items-center gap-2 text-sm">
          <ThemeToggle />
          <Link to="/admin/compte" className="hidden hover:underline sm:block">{user.name}</Link>
        </div>
      </header>
      <div className="relative flex min-h-0 flex-1">
        {isOpen && <button type="button" aria-label="Fermer le menu" className="absolute inset-0 z-10 bg-black/50 md:hidden" onClick={() => setOpen(false)} />}
        <aside className={`${isOpen ? "flex" : "hidden"} ${isDocked ? "md:flex" : "md:hidden"} absolute inset-y-0 left-0 z-20 w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-surface p-3 md:static`}>
          <Navigation onNavigate={() => setOpen(false)} />
        </aside>
        <main className="dotted min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex max-w-[1500px] flex-col gap-6 p-4 sm:p-6">
            <Suspense fallback={<Loading />}><Outlet /></Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}

const NAV_ITEM = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition";

function Navigation({ onNavigate }: { onNavigate: () => void }) {
  const { can } = useAuth();
  const client = useQueryClient();
  const logout = useAction(async () => {
    await unwrap(api.auth.logout.post());
    // Vide le cache : la personne suivante sur ce poste ne doit rien voir.
    client.clear();
    window.location.assign("/connexion");
  });
  return (
    <nav aria-label="Back office" className="flex flex-1 flex-col gap-1">
      {ADMIN_MODULES.map(({ section, modules }) => {
        const visible = modules.filter((m) => !m.permission || can(m.permission));
        if (visible.length === 0) return null;
        return (
          <div key={section ?? "main"} className="flex flex-col gap-0.5">
            {section && <p className="mt-3 px-3 pb-1 font-mono text-[11px] tracking-[0.15em] text-muted uppercase">{section}_</p>}
            {visible.map(({ path, label, icon: Icon }) => (
              <NavLink key={path} to={path ? `/admin/${path}` : "/admin"} end={path === ""} onClick={onNavigate}
                className={({ isActive }) => `${NAV_ITEM} ${isActive ? "bg-nav-active font-bold text-nav-active-foreground" : "hover:bg-background"}`}>
                <Icon size={17} /> {label}
              </NavLink>
            ))}
          </div>
        );
      })}
      <div className="mt-auto flex flex-col gap-0.5 pt-6">
        <Link to="/" className={`${NAV_ITEM} text-muted hover:bg-background`}><ExternalLink size={17} /> Site public</Link>
        <button type="button" onClick={() => logout.mutate(undefined)} className={`${NAV_ITEM} cursor-pointer text-danger hover:bg-danger-soft`}><LogOut size={17} /> Se déconnecter</button>
      </div>
    </nav>
  );
}

export function RequirePermission({ permission, children }: { permission?: Permission; children: ReactNode }) {
  const { can } = useAuth();
  if (permission && !can(permission)) return <><PageHeader eyebrow="accès refusé" title="Page réservée" /><p>Ton rôle ne donne pas accès à cette page.</p></>;
  return children;
}
