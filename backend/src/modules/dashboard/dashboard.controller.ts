import { Elysia } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import type { CurrentUser } from "#auth/session";
import { prisma } from "#db/prisma";
import { stockService } from "#modules/stock/stock.service";
import { treasuryService } from "#modules/treasury/treasury.service";

async function getDashboard(user: CurrentUser) {
  const now = new Date();
  const inTwoWeeks = new Date(now.getTime() + 14 * 86_400_000);
  const [upcomingEvents, eventCount, stock, myTasks, openShifts, myShifts, overdueLoans, newMessages, treasury] =
    await Promise.all([
      prisma.event.findMany({
        where: { endsAt: { gte: now }, status: { not: "CANCELLED" } },
        orderBy: { startsAt: "asc" },
        take: 5,
        select: { id: true, title: true, startsAt: true, location: true, status: true },
      }),
      prisma.event.count({ where: { endsAt: { gte: now }, status: { not: "CANCELLED" } } }),
      stockService.list(),
      prisma.task.findMany({
        where: { assigneeId: user.id, status: { not: "DONE" } },
        orderBy: { dueAt: { sort: "asc", nulls: "last" } },
        take: 6,
        select: { id: true, title: true, dueAt: true, priority: true, event: { select: { id: true, title: true } } },
      }),
      prisma.shift.findMany({
        where: { startsAt: { gte: now, lte: inTwoWeeks } },
        orderBy: { startsAt: "asc" },
        select: { id: true, title: true, startsAt: true, endsAt: true, slots: true, _count: { select: { signups: true } } },
      }),
      prisma.shift.findMany({
        where: { endsAt: { gte: now }, signups: { some: { userId: user.id } } },
        orderBy: { startsAt: "asc" },
        take: 5,
        select: { id: true, title: true, startsAt: true, endsAt: true },
      }),
      prisma.loan.findMany({
        where: { returnedAt: null, dueAt: { lt: now } },
        orderBy: { dueAt: "asc" },
        select: { id: true, borrowerName: true, dueAt: true, quantity: true, item: { select: { name: true } } },
      }),
      prisma.message.count({ where: { status: "NEW" } }),
      treasuryService.summary(),
    ]);

  return {
    upcomingEvents,
    eventCount,
    lowStock: stock.filter((i) => i.isLow).map(({ id, name, quantity, minQuantity, unit }) => ({ id, name, quantity, minQuantity, unit })),
    expiringStock: stock
      .filter((i) => i.expiresAt && i.expiresAt <= inTwoWeeks && i.quantity > 0)
      .map(({ id, name, expiresAt }) => ({ id, name, expiresAt })),
    myTasks,
    myShifts,
    understaffedShifts: openShifts.filter((s) => s._count.signups < s.slots),
    overdueLoans,
    newMessages,
    balanceCents: treasury.balanceCents,
  };
}

export const dashboardController = new Elysia({ prefix: "/dashboard", tags: ["Tableau de bord"] })
  .use(authPlugin)
  .get("/", ({ user }) => getDashboard(user), { can: "dashboard:read" });
