import { Menu, X } from "lucide-react";
import { Suspense, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Loading } from "@/ui/layout";
import { ThemeToggle } from "@/ui/ThemeToggle";

const LINKS = [
  { to: "/evenements", label: "Événements" },
  { to: "/equipe", label: "L'équipe" },
  { to: "/comptes-rendus", label: "Comptes-rendus" },
  { to: "/contact", label: "Contact" },
];

export function PublicLayout() {
  const { user } = useAuth();
  const [isOpen, setOpen] = useState(false);
  return (
    <div className="dotted flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-topbar text-topbar-foreground">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
          <Link to="/" className="mr-6 font-display text-xl">EpiCenter</Link>
          <nav aria-label="Principal" className={`${isOpen ? "flex" : "hidden"} absolute inset-x-0 top-full flex-col gap-1 border-b border-border bg-topbar p-3 md:static md:flex md:flex-row md:border-0 md:p-0`}>
            {LINKS.map(({ to, label }) => (
              <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `rounded-lg px-3 py-1.5 text-sm hover:bg-white/15 ${isActive ? "bg-white/20 font-bold" : ""}`}>{label}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link to="/admin" className="rounded-lg border border-current/40 px-3 py-1.5 text-sm hover:bg-white/15">{user ? "Back office" : "Espace BDE"}</Link>
            <button type="button" aria-label="Menu" aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} className="cursor-pointer rounded-lg p-2 hover:bg-white/15 md:hidden">{isOpen ? <X size={20} /> : <Menu size={20} />}</button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:py-8">
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      <footer className="border-t border-border bg-surface">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-4 px-4 py-5 text-sm text-muted">
          <span>© {new Date().getFullYear()} EpiCenter · BDE Epitech Nice</span>
          <span className="flex gap-4">
            <a className="hover:text-brand-text" href="https://www.twitch.tv/epitechnice" target="_blank" rel="noreferrer">Twitch</a>
            <a className="hover:text-brand-text" href="https://github.com/Pekkatrol/EpiCenter" target="_blank" rel="noreferrer">GitHub</a>
            <a className="hover:text-brand-text" href="mailto:bde.nice@epitech.eu">bde.nice@epitech.eu</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
