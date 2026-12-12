import type { BetterAuthPlugin } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";

export type PermissionChecker = {
  api: {
    hasPermission: (args: {
      headers: Headers;
      body: { organizationId?: string; permissions: Record<string, string[]> };
    }) => Promise<{ success: boolean }>;
  };
};

export async function canReadMemberEmails(
  auth: PermissionChecker,
  caller: { role?: string | null; headers: Headers },
  organizationId: string | undefined,
): Promise<boolean> {
  if (caller.role === "admin") return true;
  try {
    const result = await auth.api.hasPermission({
      headers: caller.headers,
      body: { organizationId, permissions: { email: ["read"] } },
    });
    return result.success === true;
  } catch {
    return false;
  }
}

export function visibleEmail(
  email: string | null | undefined,
  opts: { allowed: boolean; isSelf: boolean },
): string | null {
  if (!email) return null;
  return opts.allowed || opts.isSelf ? email : null;
}

type Fields = Record<string, unknown>;

function isRecord(value: unknown): value is Fields {
  return typeof value === "object" && value !== null;
}

function redactFullOrganization(payload: Fields, allowed: boolean, selfId: string): Fields {
  return {
    ...payload,
    members: Array.isArray(payload.members)
      ? payload.members.map((member) => {
          if (!isRecord(member) || !isRecord(member.user)) return member;
          return {
            ...member,
            user: {
              ...member.user,
              email: visibleEmail(
                typeof member.user.email === "string" ? member.user.email : null,
                { allowed, isSelf: member.userId === selfId },
              ),
            },
          };
        })
      : payload.members,
    invitations: Array.isArray(payload.invitations)
      ? payload.invitations.map((invitation) =>
          isRecord(invitation)
            ? { ...invitation, email: allowed ? invitation.email : null }
            : invitation,
        )
      : payload.invitations,
  };
}

export function emailVisibility(options: { getAuth: () => PermissionChecker | undefined }) {
  return {
    id: "email-visibility",
    hooks: {
      before: [
        {
          matcher: (ctx) => ctx.path === "/organization/list-members",
          handler: createAuthMiddleware(async (ctx) => {
            if (!ctx.request) return;
            throw new APIError("FORBIDDEN", {
              message:
                "Use POST /api/rpc/auth/listMembers — member emails are permission-filtered there",
            });
          }),
        },
      ],
      after: [
        {
          matcher: (ctx) => ctx.path === "/organization/get-full-organization",
          handler: createAuthMiddleware(async (ctx) => {
            if (!ctx.request) return;
            const auth = options.getAuth();
            const session = await getSessionFromCtx(ctx);
            if (!auth || !session?.user) return;
            const returned = ctx.context.returned;
            const wrapped =
              isRecord(returned) && returned._flag === "json" && "body" in returned
                ? returned
                : null;
            const payload = wrapped ? wrapped.body : returned;
            if (!isRecord(payload) || typeof payload.id !== "string") return;
            const allowed = await canReadMemberEmails(
              auth,
              {
                role: (session.user as { role?: string | null }).role,
                headers: ctx.headers instanceof Headers ? ctx.headers : new Headers(),
              },
              payload.id,
            );
            const redacted = redactFullOrganization(payload, allowed, session.user.id);
            return wrapped ? { ...wrapped, body: redacted } : redacted;
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
}
