import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { admin, haveIBeenPwned, organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import { siwn } from "better-near-auth";
import type { Database } from "./db/layer";
import * as schema from "./db/schema";
import { emailVisibility, type PermissionChecker } from "./email-visibility";
import {
  activateDefaultOrganization,
  ensurePersonalOrganization,
  rememberActiveOrganization,
} from "./personal-organization";

const statements = {
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  email: ["read"],
} as const;

export const roleGrants: Record<string, Record<string, string[]>> = {
  owner: {
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    email: ["read"],
  },
  admin: {
    organization: ["update"],
    member: ["create", "update", "delete"],
    invitation: ["create", "cancel"],
    email: ["read"],
  },
  member: {},
};

const ac = createAccessControl(statements);
const roles = Object.fromEntries(
  Object.entries(roleGrants).map(([name, grants]) => [name, ac.newRole(grants as never)]),
);

export type Email = { to: string; subject: string; text: string };

export type AuthSettings = {
  baseUrl: string;
  secret: string;
  trustedOrigins: string[];
  ipAddressHeaders: string[];
  recipients: { mainnet: string; testnet: string };
  rpcUrl?: string;
  readRpcUrl?: string;
  fastnearApiKey?: string;
  membershipLimit: number;
  sendEmail: (email: Email) => Promise<void>;
};

export function createAuth(settings: AuthSettings, db: Database) {
  const send = (email: Email) => settings.sendEmail(email);
  let permissionChecker: PermissionChecker | undefined;
  const auth = betterAuth({
    database: drizzleAdapter(db, { provider: "pg", schema }),
    baseURL: settings.baseUrl,
    secret: settings.secret,
    trustedOrigins: settings.trustedOrigins,
    user: {
      additionalFields: {
        locale: { type: "string", required: false, input: true },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      sendResetPassword: ({ user, url }) =>
        send({
          to: user.email,
          subject: "Reset your password",
          text: `Click the link to reset your password: ${url}`,
        }),
    },
    emailVerification: {
      sendVerificationEmail: ({ user, url }) =>
        send({
          to: user.email,
          subject: "Verify your email",
          text: `Click the link to verify your email: ${url}`,
        }),
    },
    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ["siwn", "email-password"],
        allowDifferentEmails: true,
        updateUserInfoOnLink: true,
      },
    },
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await ensurePersonalOrganization(db, user);
          },
        },
      },
      session: {
        create: {
          after: async (session) => {
            await activateDefaultOrganization(db, session).catch((error) => {
              console.warn("[Auth] Failed to activate default organization", error);
            });
          },
        },
        update: {
          after: async (session) => {
            await rememberActiveOrganization(db, session).catch((error) => {
              console.warn("[Auth] Failed to remember organization preference", error);
            });
          },
        },
      },
    },
    advanced: {
      useSecureCookies: settings.baseUrl.startsWith("https://"),
      defaultCookieAttributes: { sameSite: "lax", httpOnly: true },
      ipAddress: { ipAddressHeaders: settings.ipAddressHeaders },
    },
    plugins: [
      siwn({
        recipients: settings.recipients,
        apiKey: settings.fastnearApiKey,
        rpcUrl: settings.rpcUrl,
        readRpcUrl: settings.readRpcUrl,
      }),
      admin({ defaultRole: "user", adminRoles: ["admin"] }),
      haveIBeenPwned({ enabled: process.env.NODE_ENV !== "test" }),
      emailVisibility({ getAuth: () => permissionChecker }),
      organization({
        ac,
        roles,
        membershipLimit: settings.membershipLimit,
        requireEmailVerificationOnInvitation: true,
        schema: {
          organization: {
            additionalFields: {
              status: { type: "string", required: false, input: false, defaultValue: "active" },
            },
          },
        },
        sendInvitationEmail: (data) =>
          send({
            to: data.email,
            subject: `Invitation to join ${data.organization.name}`,
            text: `You've been invited by ${data.inviter.user.name} (${data.inviter.user.email}) to join ${data.organization.name}.\n\nClick here to accept: ${settings.baseUrl}/accept-invitation/${data.id}`,
          }),
      }),
    ],
  });
  permissionChecker = auth;
  return auth;
}

export type Auth = ReturnType<typeof createAuth>;
