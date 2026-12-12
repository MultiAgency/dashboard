import { eq } from "drizzle-orm";
import type { z } from "zod";
import { type Auth, roleGrants } from "./auth";
import type { requestContextSchema } from "./contract";
import type { Database } from "./db/layer";
import * as schema from "./db/schema";
import { isPersonalOrganization, parseJsonObject } from "./personal-organization";

type RequestContext = z.input<typeof requestContextSchema>;

const noOrganization: RequestContext["organization"] = {
  activeOrganizationId: null,
  organization: null,
  member: null,
  isPersonal: false,
  hasOrganization: false,
  teams: [],
  activeTeamId: null,
};

export async function resolveRequestContext(
  auth: Auth,
  db: Database,
  headers: Headers,
): Promise<RequestContext> {
  const signedIn = await auth.api.getSession({ headers });
  if (!signedIn?.user) {
    return {
      user: null,
      userId: null,
      isAuthenticated: false,
      authMethod: "none",
      principal: null,
      apiKey: null,
      permissions: null,
      session: null,
      near: { primaryAccountId: null, linkedAccounts: [], hasNearAccount: false },
      organization: noOrganization,
    };
  }

  const raw = signedIn.user as typeof signedIn.user & {
    role?: string | null;
    isAnonymous?: boolean | null;
    locale?: string | null;
  };
  const user = {
    id: raw.id,
    name: raw.name,
    email: raw.email,
    emailVerified: raw.emailVerified ?? false,
    image: raw.image ?? null,
    role: raw.role ?? null,
    isAnonymous: raw.isAnonymous ?? null,
    locale: raw.locale ?? null,
  };
  const activeOrganizationId =
    (signedIn.session as { activeOrganizationId?: string | null }).activeOrganizationId ?? null;

  const [nearAccounts, memberships] = await Promise.all([
    db.query.nearAccount.findMany({ where: eq(schema.nearAccount.userId, user.id) }),
    db.query.member.findMany({
      where: eq(schema.member.userId, user.id),
      with: { organization: true },
    }),
  ]);

  const primary = nearAccounts.find((account) => account.isPrimary) ?? nearAccounts[0];
  const active = activeOrganizationId
    ? memberships.find((m) => m.organization?.id === activeOrganizationId)
    : undefined;
  const organizations = memberships.flatMap((m) =>
    m.organization
      ? [
          {
            id: m.organization.id,
            role: m.role,
            name: m.organization.name,
            slug: m.organization.slug,
          },
        ]
      : [],
  );

  return {
    user,
    userId: user.id,
    isAuthenticated: true,
    authMethod: "session",
    principal: { type: "user", userId: user.id, user },
    apiKey: null,
    permissions: active ? (roleGrants[active.role] ?? {}) : null,
    session: {
      id: signedIn.session.id,
      token: signedIn.session.token,
      userId: signedIn.session.userId,
      expiresAt: signedIn.session.expiresAt,
      activeOrganizationId,
      activeTeamId: null,
      user,
    },
    near: {
      primaryAccountId: primary?.accountId ?? null,
      linkedAccounts: nearAccounts.map((account) => ({
        accountId: account.accountId,
        network: account.network,
        publicKey: account.publicKey,
        isPrimary: account.isPrimary ?? false,
      })),
      hasNearAccount: nearAccounts.length > 0,
    },
    organization: active?.organization
      ? {
          activeOrganizationId,
          organization: {
            id: active.organization.id,
            name: active.organization.name,
            slug: active.organization.slug,
            logo: active.organization.logo,
            status: active.organization.status,
            metadata: parseJsonObject(active.organization.metadata),
          },
          member: { id: active.id, role: active.role },
          isPersonal: isPersonalOrganization(active.organization, user.id),
          hasOrganization: true,
          teams: [],
          activeTeamId: null,
        }
      : noOrganization,
    ...(organizations.length > 0 ? { organizations } : {}),
  };
}
