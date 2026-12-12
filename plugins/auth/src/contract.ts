import "@orpc/openapi/extensions/route";
import { oc } from "@orpc/contract";
import { BAD_REQUEST, FORBIDDEN, NOT_FOUND, UNAUTHORIZED } from "every-plugin/errors";
import { z } from "zod";

const Errors = { UNAUTHORIZED, FORBIDDEN, NOT_FOUND, BAD_REQUEST } as const;

const permissionsSchema = z.record(z.string(), z.array(z.string()));

const sessionUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  image: z.string().nullable(),
  role: z.string().nullable(),
  isAnonymous: z.boolean().nullable(),
  locale: z.string().nullable(),
});

const organizationInfoSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  logo: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.unknown()).nullable().optional(),
  status: z.enum(["active", "pending", "rejected"]).default("active"),
});

export const requestContextSchema = z.object({
  user: sessionUserSchema.nullable(),
  userId: z.string().nullable(),
  isAuthenticated: z.boolean(),
  authMethod: z.enum(["session", "apiKey", "anonymous", "none"]),
  principal: z
    .union([
      z.object({ type: z.literal("user"), userId: z.string(), user: sessionUserSchema }),
      z.object({ type: z.literal("organization"), organizationId: z.string() }),
      z.object({
        type: z.literal("anonymous"),
        userId: z.string(),
        user: sessionUserSchema.nullable(),
      }),
    ])
    .nullable(),
  apiKey: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      permissions: permissionsSchema.nullable(),
    })
    .nullable(),
  permissions: permissionsSchema.nullable(),
  session: z
    .object({
      id: z.string(),
      token: z.string(),
      userId: z.string(),
      expiresAt: z.date(),
      activeOrganizationId: z.string().nullable(),
      activeTeamId: z.string().nullable(),
      user: sessionUserSchema,
    })
    .nullable(),
  near: z.object({
    primaryAccountId: z.string().nullable(),
    linkedAccounts: z.array(
      z.object({
        accountId: z.string(),
        network: z.string(),
        publicKey: z.string(),
        isPrimary: z.boolean(),
      }),
    ),
    hasNearAccount: z.boolean(),
  }),
  nearAccountId: z.string().nullable().optional(),
  organization: z.object({
    activeOrganizationId: z.string().nullable(),
    organization: organizationInfoSchema.nullable(),
    member: z.object({ id: z.string(), role: z.string() }).nullable(),
    isPersonal: z.boolean(),
    hasOrganization: z.boolean(),
    teams: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        areas: z.array(z.string()),
        permissions: permissionsSchema,
      }),
    ),
    activeTeamId: z.string().nullable(),
  }),
  organizations: z
    .array(
      z.object({
        id: z.string(),
        role: z.string(),
        name: z.string().optional(),
        slug: z.string().optional(),
      }),
    )
    .optional(),
});

const memberWithUserSchema = z.object({
  id: z.string(),
  userId: z.string(),
  organizationId: z.string(),
  role: z.string(),
  createdAt: z.date(),
  user: z
    .object({
      id: z.string(),
      name: z.string().nullable(),
      email: z.string().nullable(),
      image: z.string().nullable(),
    })
    .nullable(),
});

const invitationSchema = z.object({
  id: z.string(),
  organizationId: z.string(),
  email: z.string().nullable(),
  role: z.string().nullable(),
  status: z.string(),
  expiresAt: z.date(),
  inviterId: z.string(),
  teamId: z.string().nullable(),
  nearAccountId: z.string().nullable(),
  nearNetwork: z.enum(["mainnet", "testnet"]).nullable(),
});

const sessionDataSchema = z.object({
  session: z
    .object({
      id: z.string(),
      token: z.string(),
      userId: z.string(),
      expiresAt: z.date(),
      activeOrganizationId: z.string().nullable(),
    })
    .nullable(),
  user: sessionUserSchema.nullable(),
});

export const contract = {
  getSession: oc
    .route({ method: "GET", path: "/v1/auth/session" })
    .output(sessionDataSchema)
    .errors(Errors),

  getContext: oc
    .route({ method: "GET", path: "/v1/auth/context" })
    .output(requestContextSchema)
    .errors(Errors),

  listOrganizations: oc
    .route({ method: "GET", path: "/v1/auth/organizations" })
    .output(z.array(organizationInfoSchema.extend({ createdAt: z.date() })))
    .errors(Errors),

  deleteOrganization: oc
    .route({ method: "POST", path: "/v1/auth/organizations/delete" })
    .input(z.object({ organizationId: z.string() }))
    .output(z.object({ success: z.boolean() }))
    .errors(Errors),

  listMembers: oc
    .route({ method: "GET", path: "/v1/auth/members" })
    .input(
      z.object({
        organizationId: z.string().optional(),
        limit: z.number().optional(),
        offset: z.number().optional(),
      }),
    )
    .output(z.object({ members: z.array(memberWithUserSchema), total: z.number() }))
    .errors(Errors),

  listUserInvitations: oc
    .route({ method: "GET", path: "/v1/auth/invitations/user" })
    .output(
      z.array(
        invitationSchema.extend({
          organizationName: z.string().optional(),
          organizationSlug: z.string().optional(),
        }),
      ),
    )
    .errors(Errors),
};

export type ContractType = typeof contract;
