import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarClock, CalendarDays, ClipboardCheck, HandHelping, ListChecks, Megaphone, PackageX } from "lucide-react";
import { Link } from "react-router-dom";
import { api, unwrap } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate, formatDateTime, formatDay, formatLongDate, formatMoney, formatUnits, isExpired, isPast, weekNumber } from "@/lib/format";
import { LinkButton } from "@/ui/buttons";
import { Empty, Hero, HeroStat, PageHeader, Panel, QueryView, Row } from "@/ui/layout";

const loadDashboard = () => unwrap(api.dashboard.get());
type Dashboard = Awaited<ReturnType<typeof loadDashboard>>;

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["dashboard"], queryFn: loadDashboard });
  return (
    <>
      <Hero tag="EpiCenter" title={`${greeting()}, ${user?.name.split(" ")[0]}`} subtitle={formatLongDate(new Date())}>
        <div className="mt-6 flex flex-wrap gap-2">
          <LinkButton to="/admin/posts" variant="white"><Megaphone size={16} /> Publier une annonce</LinkButton>
          <LinkButton to="/admin/stock/comptage" variant="white"><ClipboardCheck size={16} /> Compter le stock</LinkButton>
        </div>
        {query.data && (
          <div className="mt-8 grid gap-0.5 sm:grid-cols-2 xl:grid-cols-4">
            <HeroStat label="Événements" value={query.data.eventCount} caption="à venir" />
            <HeroStat label="À racheter" value={query.data.lowStock.length} caption="articles sous le seuil" />
            <HeroStat label="Messages" value={query.data.newMessages} caption="non lus" />
            <HeroStat label="Trésorerie" value={formatMoney(query.data.balanceCents)} caption="solde actuel" />
          </div>
        )}
      </Hero>
      <PageHeader eyebrow="à venir" title="Ce qui t'attend" aside={`semaine ${weekNumber(new Date())}`} />
      <QueryView query={query}>{(data) => <Panels data={data} />}</QueryView>
    </>
  );
}

function More({ to, label }: { to: string; label: string }) {
  return <Link to={to} aria-label={label} className="text-muted hover:text-brand-text"><ArrowRight size={18} /></Link>;
}

function Panels({ data }: { data: Dashboard }) {
  const list = "flex flex-col gap-2";
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Panel title="Prochains événements" icon={CalendarDays} actions={<More to="/admin/evenements" label="Tous les événements" />}>
        {data.upcomingEvents.length === 0 ? <Empty>Aucun événement prévu.</Empty> : (
          <ul className={list}>{data.upcomingEvents.map((e) => <Row key={e.id}><Link to={`/admin/evenements/${e.id}`} className="flex-1 font-bold hover:text-brand-text">{e.title}{e.status === "DRAFT" && <span className="font-normal text-muted"> (brouillon)</span>}</Link><span className="text-muted">{formatDateTime(e.startsAt)}</span></Row>)}</ul>
        )}
      </Panel>
      <Panel title="Mes tâches" icon={ListChecks} tone="success" actions={<More to="/admin/taches" label="Toutes les tâches" />}>
        {data.myTasks.length === 0 ? <Empty>Rien ne t'est assigné.</Empty> : (
          <ul className={list}>{data.myTasks.map((t) => <Row key={t.id}><span className="flex-1"><b>{t.title}</b>{t.event && <span className="block text-xs text-muted">{t.event.title}</span>}</span>{t.dueAt && <span className={isPast(t.dueAt) ? "font-bold text-danger" : "text-muted"}>{formatDay(t.dueAt)}</span>}</Row>)}</ul>
        )}
      </Panel>
      <Panel title="Créneaux" icon={CalendarClock} actions={<More to="/admin/permanences" label="Tous les créneaux" />}>
        {data.myShifts.length + data.understaffedShifts.length === 0 ? <Empty>Aucun créneau à tenir.</Empty> : (
          <ul className={list}>
            {data.myShifts.map((s) => <Row key={s.id} className="border-l-3 border-l-brand-text"><span className="flex-1"><b>{s.title}</b><span className="block text-xs text-muted">Tu y es</span></span><span className="text-muted">{formatDateTime(s.startsAt)}</span></Row>)}
            {data.understaffedShifts.filter((s) => !data.myShifts.some((mine) => mine.id === s.id)).map((s) => <Row key={s.id}><span className="flex-1">{s.title}<span className="block text-xs text-highlight">Il manque {s.slots - s._count.signups} personne(s)</span></span><span className="text-muted">{formatDateTime(s.startsAt)}</span></Row>)}
          </ul>
        )}
      </Panel>
      <Panel title="Stock à surveiller" icon={PackageX} tone="danger" actions={<More to="/admin/stock" label="Tout l'inventaire" />}>
        {data.lowStock.length + data.expiringStock.length === 0 ? <Empty>Le stock est bon.</Empty> : (
          <ul className={list}>
            {data.lowStock.map((i) => <Row key={i.id}><span className="flex-1">{i.name}</span><span><b className="text-danger">{i.quantity}</b> <span className="text-muted">/ {formatUnits(i.minQuantity, i.unit)}</span></span></Row>)}
            {data.expiringStock.map((i) => <Row key={`exp-${i.id}`}><span className="flex-1">{i.name}</span><span className="text-danger">{i.expiresAt && `${isExpired(i.expiresAt) ? "périmé le" : "périme le"} ${formatDate(i.expiresAt)}`}</span></Row>)}
          </ul>
        )}
      </Panel>
      {data.overdueLoans.length > 0 && (
        <Panel title="Prêts en retard" icon={HandHelping} tone="danger" actions={<More to="/admin/prets" label="Tous les prêts" />}>
          <ul className={list}>{data.overdueLoans.map((l) => <Row key={l.id}><span className="flex-1"><b>{l.item.name}</b> × {l.quantity} · {l.borrowerName}</span><span className="text-danger">{formatDate(l.dueAt)}</span></Row>)}</ul>
        </Panel>
      )}
    </div>
  );
}
