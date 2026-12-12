import { ORPCError } from "@orpc/server";
import { Context, Effect, Layer } from "effect";
import { buildScoped, createPlugin } from "every-plugin";
import { z } from "zod";
import { type Auth, createAuth, type Email } from "./auth";
import { contract } from "./contract";
import { type Database, DatabaseLive, DatabaseTag } from "./db/layer";
import { canReadMemberEmails, visibleEmail } from "./email-visibility";
import { resolveRequestContext } from "./request-context";

const variables = z.object({
  baseUrl: z.string().optional(),
  trustedOrigins: z.array(z.string()).default([]),
  ipAddress: z
    .object({ ipAddressHeaders: z.array(z.string()) })
    .default({ ipAddressHeaders: ["x-forwarded-for"] }),
  organizationMembershipLimit: z.number().int().positive().default(1000),
  email: z.object({ from: z.string() }).optional(),
  siwn: z.object({
    recipients: z.object({ mainnet: z.string(), testnet: z.string() }),
    rpcUrl: z.string().optional(),
    readRpcUrl: z.string().optional(),
  }),
});

const secrets = z.object({
  AUTH_DATABASE_URL: z.string().default("pglite:.bos/db/auth"),
  BETTER_AUTH_SECRET: z.string().min(1),
  FASTNEAR_API_KEY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
});

type AuthServices = {
  auth: Auth;
  db: Database;
  handler: (request: Request) => Promise<Response>;
  apiKeyHeaders: string[];
};

class AuthServicesTag extends Context.Service<AuthServicesTag, AuthServices>()(
  "auth/AuthServices",
) {}

function toOrigin(value: string): string | null {
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(value);
  const candidate = /^https?:\/\//i.test(value)
    ? value
    : `${loopback ? "http" : "https"}://${value}`;
  try {
    return new URL(candidate).origin;
  } catch {
    console.warn(`[Auth] Invalid origin: ${value}`);
    return null;
  }
}

function origins(baseUrl: string | undefined, trusted: string[]) {
  const base = (baseUrl && toOrigin(baseUrl)) || "http://localhost:3000";
  const extra = trusted.map((value) => value.trim() && toOrigin(value.trim()));
  return {
    baseUrl: base,
    trustedOrigins: [...new Set([base, ...extra.filter((o): o is string => Boolean(o))])],
  };
}

function emailSender(apiKey: string | undefined, from: string | undefined) {
  return async (email: Email) => {
    if (!apiKey || !from) {
      if (process.env.NODE_ENV === "production") {
        throw new Error(
          "Email delivery is not configured (RESEND_API_KEY and email.from required)",
        );
      }
      console.log(`[Auth] Email preview to ${email.to}: ${email.subject}\n${email.text}`);
      return;
    }
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({ from, ...email }),
    });
    if (!response.ok) {
      throw new Error(`Resend rejected the email: ${response.status} ${await response.text()}`);
    }
  };
}

async function requireSession(auth: Auth, headers: Headers) {
  const session = await auth.api.getSession({ headers });
  if (!session?.user) {
    throw new ORPCError("UNAUTHORIZED", { message: "Authentication required" });
  }
  return session;
}

function call<T>(run: () => Promise<T>): Promise<T> {
  return run().catch((error: unknown) => {
    if (error instanceof ORPCError) throw error;
    const status = (error as { statusCode?: number }).statusCode;
    const message = error instanceof Error ? error.message : String(error);
    if (status === 401) throw new ORPCError("UNAUTHORIZED", { message });
    if (status === 403) throw new ORPCError("FORBIDDEN", { message });
    if (status === 404) throw new ORPCError("NOT_FOUND", { message });
    if (status === 400) throw new ORPCError("BAD_REQUEST", { message });
    throw error;
  });
}

const toDate = (value: unknown) => (value instanceof Date ? value : new Date(String(value)));

export default createPlugin({
  variables,
  secrets,
  context: z.object({
    reqHeaders: z.record(z.string(), z.string()),
  }),
  contract,
  servicesTag: AuthServicesTag,

  initialize: (config) =>
    Effect.gen(function* () {
      const db = yield* buildScoped(DatabaseTag, DatabaseLive(config));
      const { baseUrl, trustedOrigins } = origins(
        config.variables.baseUrl,
        config.variables.trustedOrigins,
      );
      const auth = createAuth(
        {
          baseUrl,
          trustedOrigins,
          secret: config.secrets.BETTER_AUTH_SECRET,
          ipAddressHeaders: config.variables.ipAddress.ipAddressHeaders,
          recipients: config.variables.siwn.recipients,
          rpcUrl: config.variables.siwn.rpcUrl,
          readRpcUrl: config.variables.siwn.readRpcUrl,
          fastnearApiKey: config.secrets.FASTNEAR_API_KEY,
          membershipLimit: config.variables.organizationMembershipLimit,
          sendEmail: emailSender(config.secrets.RESEND_API_KEY, config.variables.email?.from),
        },
        db,
      );
      yield* Effect.logInfo(`[Auth] Better Auth origin: ${baseUrl}`);
      return Layer.succeed(AuthServicesTag, {
        auth,
        db,
        handler: (request: Request) => auth.handler(request),
        apiKeyHeaders: [],
      });
    }),

  createRouter: (builder) => {
    const services = (context: { "effect/context": Context.Context<never> }) =>
      Context.get(context["effect/context"] as Context.Context<AuthServicesTag>, AuthServicesTag);

    return {
      getSession: builder.getSession.handler(async ({ context }) => {
        const { auth, db } = services(context);
        const { session, user } = await resolveRequestContext(
          auth,
          db,
          new Headers(context.reqHeaders),
        );
        return {
          session: session
            ? {
                id: session.id,
                token: session.token,
                userId: session.userId,
                expiresAt: session.expiresAt,
                activeOrganizationId: session.activeOrganizationId,
              }
            : null,
          user,
        };
      }),

      getContext: builder.getContext.handler(async ({ context }) => {
        const { auth, db } = services(context);
        return resolveRequestContext(auth, db, new Headers(context.reqHeaders));
      }),

      listOrganizations: builder.listOrganizations.handler(async ({ context }) => {
        const { auth } = services(context);
        const headers = new Headers(context.reqHeaders);
        await requireSession(auth, headers);
        const organizations = await call(() => auth.api.listOrganizations({ headers }));
        return organizations.map((org) => ({
          id: org.id,
          name: org.name,
          slug: org.slug,
          logo: org.logo ?? null,
          metadata:
            typeof org.metadata === "string" ? JSON.parse(org.metadata) : (org.metadata ?? null),
          status: (org as { status?: "active" | "pending" | "rejected" }).status ?? "active",
          createdAt: toDate(org.createdAt),
        }));
      }),

      deleteOrganization: builder.deleteOrganization.handler(async ({ input, context }) => {
        const { auth } = services(context);
        const headers = new Headers(context.reqHeaders);
        await requireSession(auth, headers);
        await call(() =>
          auth.api.deleteOrganization({ headers, body: { organizationId: input.organizationId } }),
        );
        return { success: true };
      }),

      listMembers: builder.listMembers.handler(async ({ input, context }) => {
        const { auth } = services(context);
        const headers = new Headers(context.reqHeaders);
        const session = await requireSession(auth, headers);
        const result = await call(() =>
          auth.api.listMembers({
            headers,
            query: {
              organizationId: input.organizationId,
              limit: input.limit,
              offset: input.offset,
            },
          }),
        );
        const allowed = await canReadMemberEmails(
          auth,
          { role: (session.user as { role?: string | null }).role, headers },
          input.organizationId,
        );
        return {
          members: result.members.map((member) => ({
            id: member.id,
            userId: member.userId,
            organizationId: member.organizationId,
            role: member.role,
            createdAt: toDate(member.createdAt),
            user: member.user
              ? {
                  id: member.user.id,
                  name: member.user.name,
                  email: visibleEmail(member.user.email, {
                    allowed,
                    isSelf: member.userId === session.user.id,
                  }),
                  image: member.user.image ?? null,
                }
              : null,
          })),
          total: result.total,
        };
      }),

      listUserInvitations: builder.listUserInvitations.handler(async ({ context }) => {
        const { auth } = services(context);
        const headers = new Headers(context.reqHeaders);
        const session = await requireSession(auth, headers);
        if (!session.user.emailVerified) return [];
        const invitations = await call(() => auth.api.listUserInvitations({ headers }));
        return invitations.map((invitation) => {
          const extra = invitation as { teamId?: string | null; organizationName?: string };
          return {
            id: invitation.id,
            organizationId: invitation.organizationId,
            email: invitation.email ?? null,
            role: invitation.role ?? null,
            status: invitation.status,
            expiresAt: toDate(invitation.expiresAt),
            inviterId: invitation.inviterId,
            teamId: extra.teamId ?? null,
            nearAccountId: null,
            nearNetwork: null,
            ...(extra.organizationName ? { organizationName: extra.organizationName } : {}),
          };
        });
      }),
    };
  },
});
