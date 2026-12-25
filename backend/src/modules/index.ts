import { Elysia } from "elysia";
import { auditController } from "#modules/audit/audit.controller";
import { dashboardController } from "#modules/dashboard/dashboard.controller";
import { eventsController } from "#modules/events/events.controller";
import { invoicesController } from "#modules/invoices/invoices.controller";
import { loansController } from "#modules/loans/loans.controller";
import { mediaController } from "#modules/media/media.controller";
import { membersController } from "#modules/members/members.controller";
import { memosController } from "#modules/memos/memos.controller";
import { messagesController } from "#modules/messages/messages.controller";
import { pollsController } from "#modules/polls/polls.controller";
import { postsController } from "#modules/posts/posts.controller";
import { publicController } from "#modules/public/public.controller";
import { shiftsController } from "#modules/shifts/shifts.controller";
import { stockController } from "#modules/stock/stock.controller";
import { tasksController } from "#modules/tasks/tasks.controller";
import { treasuryController } from "#modules/treasury/treasury.controller";
import { usersController } from "#modules/users/users.controller";
import { whitelistController } from "#modules/whitelist/whitelist.controller";

/** Brancher un nouveau module = une ligne ici. */
export const modules = new Elysia({ name: "modules" })
  .use(publicController)
  .use(dashboardController)
  .use(eventsController)
  .use(postsController)
  .use(stockController)
  .use(loansController)
  .use(membersController)
  .use(tasksController)
  .use(shiftsController)
  .use(memosController)
  .use(pollsController)
  .use(messagesController)
  .use(treasuryController)
  .use(invoicesController)
  .use(mediaController)
  .use(usersController)
  .use(whitelistController)
  .use(auditController);
