import { generateCodeVerifier, generateState, MicrosoftEntraId } from "arctic";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "#config/env";
import { prisma } from "#db/prisma";
import { forbidden, notFound } from "#lib/errors";

/**
 * Connexion Microsoft Entra ID (Azure AD), inactive tant que AUTH_PROVIDERS ne contient
 * pas "microsoft". Mise en service : docs/AUTHENTIFICATION.md.
 */
const config = env.microsoft;
const client = config
  ? new MicrosoftEntraId(
      config.tenantId,
      config.clientId,
      config.clientSecret,
      `${env.appUrl}/api/auth/microsoft/callback`,
    )
  : null;
const jwks = config
  ? createRemoteJWKSet(new URL(`https://login.microsoftonline.com/${config.tenantId}/discovery/v2.0/keys`))
  : null;

export const microsoftAuthService = {
  start() {
    if (!client) throw notFound("Connexion Microsoft désactivée");
    const state = generateState();
    const verifier = generateCodeVerifier();
    const url = client.createAuthorizationURL(state, verifier, ["openid", "profile", "email"]);
    url.searchParams.set("prompt", "select_account");
    return { url: url.toString(), state, verifier };
  },

  /** Échange le code, vérifie l'identité, applique la whitelist. Renvoie l'id utilisateur. */
  async finish(code: string, verifier: string): Promise<string> {
    if (!client || !config || !jwks) throw notFound("Connexion Microsoft désactivée");
    const tokens = await client.validateAuthorizationCode(code, verifier);
    // L'émetteur est figé sur notre tenant : sinon, n'importe quel tenant Azure pourrait
    // présenter un compte portant l'email d'un admin.
    const { payload } = await jwtVerify(tokens.idToken(), jwks, {
      audience: config.clientId,
      issuer: `https://login.microsoftonline.com/${config.tenantId}/v2.0`,
    });
    const claims = payload as { oid?: string; email?: string; preferred_username?: string; name?: string };
    const email = (claims.email ?? claims.preferred_username ?? "").toLowerCase();
    const microsoftId = claims.oid;
    if (!email || !microsoftId) throw forbidden("Compte Microsoft sans email");
    if (!(await prisma.whitelistEntry.findUnique({ where: { email } }))) {
      throw forbidden("Compte absent de la whitelist");
    }

    // L'identifiant Microsoft est stable, pas l'email : on suit un changement d'adresse.
    const known = await prisma.user.findUnique({ where: { microsoftId } });
    const emailTaken = await prisma.user.findUnique({ where: { email } });
    if (known && known.email !== email) {
      if (emailTaken) throw forbidden("Un autre compte utilise déjà cet email");
      await prisma.user.update({ where: { id: known.id }, data: { email } });
    }
    const user = await prisma.user.upsert({
      where: { email },
      update: { microsoftId, ...(claims.name ? { name: claims.name } : {}) },
      create: { email, microsoftId, name: claims.name ?? email },
    });
    return user.id;
  },
};
