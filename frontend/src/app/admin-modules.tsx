import type { Permission } from "@epicenter/backend/permissions";
import { CalendarClock, CalendarDays, ChartNoAxesColumn, FileText, HandHelping, Inbox, LayoutDashboard, ListChecks, Megaphone, Package, ReceiptText, ScrollText, ShieldCheck, UserRound, Users, Wallet, type LucideIcon } from "lucide-react";
import { lazy, type ComponentType } from "react";

type AdminModule = {
  path: string;
  label: string;
  icon: LucideIcon;
  /** Masque l'entrée du menu et la page ; l'API vérifie de son côté. */
  permission?: Permission;
  page: ComponentType;
  /** Sous-pages, relatives à `path`. */
  children?: { path: string; page: ComponentType }[];
};

/**
 * Registre du back office : le menu ET les routes en découlent.
 * Ajouter un module = une entrée ici (guide complet : docs/AJOUTER_UN_MODULE.md).
 */
export const ADMIN_MODULES: { section: string | null; modules: AdminModule[] }[] = [
  {
    section: null,
    modules: [{ path: "", label: "Tableau de bord", icon: LayoutDashboard, permission: "dashboard:read", page: lazy(() => import("@/features/dashboard/DashboardPage")) }],
  },
  {
    section: "Vie du BDE",
    modules: [
      { path: "evenements", label: "Événements", icon: CalendarDays, permission: "events:read", page: lazy(() => import("@/features/events/EventsPage")), children: [{ path: ":id", page: lazy(() => import("@/features/events/EventDetailPage")) }] },
      { path: "posts", label: "Posts", icon: Megaphone, permission: "posts:read", page: lazy(() => import("@/features/posts/PostsPage")) },
      { path: "messages", label: "Messages", icon: Inbox, permission: "messages:read", page: lazy(() => import("@/features/messages/MessagesPage")) },
    ],
  },
  {
    section: "Logistique",
    modules: [
      { path: "stock", label: "Inventaire", icon: Package, permission: "stock:read", page: lazy(() => import("@/features/stock/StockPage")), children: [{ path: "comptage", page: lazy(() => import("@/features/stock/StockCountPage")) }] },
      { path: "prets", label: "Prêts", icon: HandHelping, permission: "loans:read", page: lazy(() => import("@/features/loans/LoansPage")) },
      { path: "tresorerie", label: "Trésorerie", icon: Wallet, permission: "treasury:read", page: lazy(() => import("@/features/treasury/TreasuryPage")) },
      { path: "factures", label: "Factures", icon: ReceiptText, permission: "invoices:read", page: lazy(() => import("@/features/invoices/InvoicesPage")) },
    ],
  },
  {
    section: "Organisation",
    modules: [
      { path: "taches", label: "Tâches", icon: ListChecks, permission: "tasks:read", page: lazy(() => import("@/features/tasks/TasksPage")) },
      { path: "permanences", label: "Permanences", icon: CalendarClock, permission: "shifts:read", page: lazy(() => import("@/features/shifts/ShiftsPage")) },
      { path: "comptes-rendus", label: "Comptes-rendus", icon: FileText, permission: "memos:read", page: lazy(() => import("@/features/memos/MemosPage")) },
      { path: "sondages", label: "Sondages", icon: ChartNoAxesColumn, permission: "polls:read", page: lazy(() => import("@/features/polls/PollsPage")) },
      { path: "membres", label: "Membres", icon: Users, permission: "members:read", page: lazy(() => import("@/features/members/MembersPage")) },
    ],
  },
  {
    section: "Administration",
    modules: [
      { path: "whitelist", label: "Whitelist", icon: ShieldCheck, permission: "whitelist:manage", page: lazy(() => import("@/features/whitelist/WhitelistPage")) },
      { path: "journal", label: "Journal", icon: ScrollText, permission: "audit:read", page: lazy(() => import("@/features/audit/AuditPage")) },
      { path: "compte", label: "Mon compte", icon: UserRound, page: lazy(() => import("@/features/auth/AccountPage")) },
    ],
  },
];
