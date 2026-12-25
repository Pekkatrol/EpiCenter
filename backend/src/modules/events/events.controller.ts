import { Elysia, t } from "elysia";
import { authPlugin } from "#auth/auth.plugin";
import { csvResponse } from "#lib/csv";
import { idParams } from "#lib/schemas";
import { EventBody, EventPatch } from "./events.schemas.ts";
import { eventsService } from "./events.service.ts";

const registrationParams = t.Object({ id: t.String(), registrationId: t.String() });

export const eventsController = new Elysia({ prefix: "/events", tags: ["Événements"] })
  .use(authPlugin)
  .get("/", () => eventsService.list(), { can: "events:read" })
  .get("/:id", ({ params }) => eventsService.get(params.id), { can: "events:read", params: idParams })
  .post("/", ({ body, user }) => eventsService.create(body, user), { can: "events:write", body: EventBody })
  .patch("/:id", ({ params, body, user }) => eventsService.update(params.id, body, user), {
    can: "events:write",
    params: idParams,
    body: EventPatch,
  })
  .post("/:id/duplicate", ({ params, body, user }) => eventsService.duplicate(params.id, body.startsAt, user), {
    can: "events:write",
    params: idParams,
    body: t.Object({ startsAt: t.Date() }),
  })
  .delete("/:id", ({ params, user }) => eventsService.remove(params.id, user), { can: "events:write", params: idParams })
  .patch(
    "/:id/registrations/:registrationId",
    ({ params, body }) => eventsService.setCheckIn(params.id, params.registrationId, body.checkedIn),
    { can: "events:write", params: registrationParams, body: t.Object({ checkedIn: t.Boolean() }) },
  )
  .delete(
    "/:id/registrations/:registrationId",
    ({ params, user }) => eventsService.removeRegistration(params.id, params.registrationId, user),
    { can: "events:write", params: registrationParams },
  )
  .get(
    "/:id/registrations.csv",
    async ({ params }) => {
      const event = await eventsService.get(params.id);
      return csvResponse(
        "inscriptions.csv",
        ["Nom", "Email", "Inscription", "Présence"],
        event.registrations.map((r) => [r.name, r.email, r.createdAt, r.checkedInAt]),
      );
    },
    { can: "events:read", params: idParams },
  );
