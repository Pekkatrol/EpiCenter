import { Elysia, t } from "elysia";
import { env } from "#config/env";
import { activationService } from "#auth/activation.service";
import { authPlugin } from "#auth/auth.plugin";
import { localAuthService } from "#auth/local.service";
import { microsoftAuthService } from "#auth/microsoft.service";
import { createSession, destroySession, expiredCookie, oauthCookie, SESSION_COOKIE, sessionCookie } from "#auth/session";
import { clientIp } from "#lib/client-ip";
import { AppError, notFound } from "#lib/errors";
import { createRateLimiter } from "#lib/rate-limit";

const Password = t.String({ minLength: 10, maxLength: 200, error: "10 caractères minimum" });
const activationLimiter = createRateLimiter({ max: 20, windowMs: 15 * 60_000 });

function requireLocal() {
  if (!env.authProviders.includes("local")) throw notFound("Connexion par mot de passe désactivée");
}

export const authController = new Elysia({ prefix: "/auth", tags: ["Auth"] })
  .use(authPlugin)
  .get("/providers", () => ({
    local: env.authProviders.includes("local"),
    microsoft: env.authProviders.includes("microsoft"),
  }))
  .get("/me", ({ user }) => user, { signedIn: true })
  .post(
    "/login",
    async ({ body, cookie, request, server }) => {
      requireLocal();
      const userId = await localAuthService.login(body.email, body.password, clientIp(request, server));
      cookie[SESSION_COOKIE]!.set(sessionCookie(await createSession(userId)));
      return { ok: true };
    },
    { body: t.Object({ email: t.String({ maxLength: 200 }), password: t.String({ maxLength: 200 }) }) },
  )
  .post(
    "/activate",
    async ({ body, cookie, request, server }) => {
      requireLocal();
      activationLimiter.consume(clientIp(request, server));
      const userId = await activationService.redeem(body.token, body.password);
      cookie[SESSION_COOKIE]!.set(sessionCookie(await createSession(userId)));
      return { ok: true };
    },
    { body: t.Object({ token: t.String({ minLength: 10, maxLength: 200 }), password: Password }) },
  )
  .post(
    "/password",
    async ({ body, user, cookie }) => {
      requireLocal();
      await localAuthService.changePassword(user.id, body.current, body.next);
      cookie[SESSION_COOKIE]!.set(sessionCookie(await createSession(user.id)));
      return { ok: true };
    },
    { signedIn: true, body: t.Object({ current: t.String({ maxLength: 200 }), next: Password }) },
  )
  .post("/logout", async ({ cookie }) => {
    await destroySession(cookie[SESSION_COOKIE]?.value);
    cookie[SESSION_COOKIE]!.set(expiredCookie());
    return { ok: true };
  })
  .get("/microsoft", ({ cookie, redirect }) => {
    const { url, state, verifier } = microsoftAuthService.start();
    cookie.oauth_state!.set(oauthCookie(state));
    cookie.oauth_verifier!.set(oauthCookie(verifier));
    return redirect(url);
  })
  .get(
    "/microsoft/callback",
    async ({ query, cookie, redirect }) => {
      const state = cookie.oauth_state?.value;
      const verifier = cookie.oauth_verifier?.value;
      cookie.oauth_state!.set(expiredCookie());
      cookie.oauth_verifier!.set(expiredCookie());
      if (!query.code || !state || query.state !== state || typeof verifier !== "string") {
        return redirect(`${env.appUrl}/connexion?erreur=oauth`);
      }
      try {
        const userId = await microsoftAuthService.finish(query.code, verifier);
        cookie[SESSION_COOKIE]!.set(sessionCookie(await createSession(userId)));
        return redirect(`${env.appUrl}/admin`);
      } catch (error) {
        const denied = error instanceof AppError && error.status === 403;
        if (!denied) console.error("[auth/microsoft]", error);
        return redirect(`${env.appUrl}/connexion?erreur=${denied ? "whitelist" : "oauth"}`);
      }
    },
    { query: t.Object({ code: t.Optional(t.String()), state: t.Optional(t.String()) }, { additionalProperties: true }) },
  );
