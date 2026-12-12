import { createHmac, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { Context } from "effect";
import { createPluginRuntime } from "every-plugin";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Database } from "../src/db/layer";
import * as schema from "../src/db/schema";
import Plugin from "../src/index";

const PLUGIN_ID = "@multiagency/auth-plugin";
const BASE = "https://dev.multiagency.ai";
const SECRET = "test-secret-0123456789abcdef0123456789abcdef";

const inheritedVariables = {
  account: "multiagentic.near",
  domain: BASE,
  hostUrl: BASE,
  baseUrl: BASE,
  organizationMembershipLimit: 1000,
  deviceLink: { clientId: "everything-dev-web" },
  passkey: { rpID: "everything.dev", rpName: "everything.dev" },
  socialProviders: { github: {}, google: {} },
  referral: { maskReferredUserEmail: true },
  ipAddress: { ipAddressHeaders: ["x-real-ip"] },
  siwn: {
    recipients: {
      mainnet: "multiagency.sputnik-dao.near",
      testnet: "multiagency.sputnikv2.testnet",
    },
    rpcUrl: "https://rpc.mainnet.near.org",
    readRpcUrl: "https://free.rpc.fastnear.com",
    relayer: { whitelistedContracts: ["dev.everything.near"] },
  },
  trustedOrigins: ["http://localhost:3000"],
  email: { from: "noreply@multiagency.ai" },
};

type Client = ReturnType<Awaited<ReturnType<typeof usePlugin>>["createClient"]>;

let runtime: ReturnType<typeof createPluginRuntime>;
let plugin: Awaited<ReturnType<typeof usePlugin>>;
let handler: (request: Request) => Promise<Response>;
let db: Database;
const mail: string[] = [];

function usePlugin() {
  return (runtime as any).usePlugin(PLUGIN_ID, {
    variables: inheritedVariables,
    secrets: { AUTH_DATABASE_URL: ":memory:", BETTER_AUTH_SECRET: SECRET },
  }) as Promise<{ initialized: any; createClient: (context?: object) => any }>;
}

function auth(path: string, init: { body?: unknown; cookie?: string } = {}) {
  return handler(
    new Request(`${BASE}/api/auth${path}`, {
      method: init.body ? "POST" : "GET",
      headers: {
        "content-type": "application/json",
        origin: BASE,
        "x-real-ip": "203.0.113.7",
        ...(init.cookie ? { cookie: init.cookie } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
    }),
  );
}

function client(cookie?: string): Client {
  return plugin.createClient({ reqHeaders: cookie ? { cookie } : {} });
}

async function signUpAndIn(email: string, name: string) {
  const signUp = await auth("/sign-up/email", {
    body: { email, password: "correct horse battery staple", name },
  });
  expect(signUp.status).toBe(200);
  await db.update(schema.user).set({ emailVerified: true }).where(eq(schema.user.email, email));
  const signIn = await auth("/sign-in/email", {
    body: { email, password: "correct horse battery staple" },
  });
  expect(signIn.status).toBe(200);
  const setCookie = signIn.headers.getSetCookie().find((c) => c.includes("session_token=")) ?? "";
  const body = (await signIn.json()) as { user: { id: string } };
  return { setCookie, cookie: setCookie.split(";")[0] ?? "", userId: body.user.id };
}

beforeAll(async () => {
  vi.spyOn(console, "log").mockImplementation((...args) => {
    mail.push(args.join(" "));
  });
  runtime = createPluginRuntime({ registry: { [PLUGIN_ID]: { module: Plugin } } } as any);
  plugin = await usePlugin();
  const services = Context.get(
    plugin.initialized.effectContext,
    plugin.initialized.plugin.servicesTag,
  ) as { handler: typeof handler; db: typeof db };
  handler = services.handler;
  db = services.db;
});

afterAll(async () => {
  await runtime.shutdown();
});

describe("auth plugin on the rc.46 host interface", () => {
  let owner: Awaited<ReturnType<typeof signUpAndIn>>;
  let agencyId = "";

  it("accepts the inherited variables and exposes the services the host reads", () => {
    expect(plugin.initialized.plugin.servicesTag).toBeDefined();
    expect(typeof handler).toBe("function");
  });

  it("answers an anonymous request with the empty context shape", async () => {
    const ctx = await client().getContext();
    expect(ctx).toMatchObject({
      user: null,
      isAuthenticated: false,
      authMethod: "none",
      near: { primaryAccountId: null, linkedAccounts: [], hasNearAccount: false },
      organization: { activeOrganizationId: null, hasOrganization: false, teams: [] },
    });
  });

  it("signs in with email and issues today's session cookie", async () => {
    owner = await signUpAndIn("owner@example.com", "Owner");
    expect(mail.some((m) => m.includes("Verify your email"))).toBe(true);
    expect(owner.setCookie).toMatch(/^__Secure-better-auth\.session_token=/);
    expect(owner.setCookie).toMatch(/; Secure/);
    expect(owner.setCookie).toMatch(/; HttpOnly/);
    expect(owner.setCookie).toMatch(/SameSite=Lax/i);
    expect(owner.setCookie).not.toMatch(/Domain=/i);
  });

  it("gives a new user a personal organization and activates it on sign-in", async () => {
    const ctx = await client(owner.cookie).getContext();
    expect(ctx.userId).toBe(owner.userId);
    expect(ctx.organization.isPersonal).toBe(true);
    expect(ctx.organization.member.role).toBe("owner");
    expect(ctx.organization.organization.slug).toBe(owner.userId);
    expect(ctx.permissions).toMatchObject({ email: ["read"] });
    const session = await client(owner.cookie).getSession();
    expect(session.user.id).toBe(owner.userId);
    expect(session.session.activeOrganizationId).toBe(ctx.organization.activeOrganizationId);
  });

  it("switches to a created organization and carries its metadata", async () => {
    const created = await auth("/organization/create", {
      cookie: owner.cookie,
      body: { name: "Agency", slug: "agency", metadata: { daoAccountId: "x.sputnik-dao.near" } },
    });
    expect(created.status).toBe(200);
    agencyId = ((await created.json()) as { id: string }).id;
    const active = await auth("/organization/set-active", {
      cookie: owner.cookie,
      body: { organizationId: agencyId },
    });
    expect(active.status).toBe(200);
    const ctx = await client(owner.cookie).getContext();
    expect(ctx.organization).toMatchObject({
      activeOrganizationId: agencyId,
      isPersonal: false,
      member: { role: "owner" },
      organization: { metadata: { daoAccountId: "x.sputnik-dao.near" }, status: "active" },
    });
    expect(ctx.organizations.map((o: { slug: string }) => o.slug).sort()).toEqual(
      ["agency", owner.userId].sort(),
    );
    const [user] = await db.select().from(schema.user).where(eq(schema.user.id, owner.userId));
    expect(user?.lastActiveOrganizationId).toBe(agencyId);
  });

  it("lists only the caller's organizations and refuses anonymous callers", async () => {
    const listed = await client(owner.cookie).listOrganizations();
    expect(listed.map((o: { slug: string }) => o.slug).sort()).toEqual(
      ["agency", owner.userId].sort(),
    );
    await expect(client().listOrganizations()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("invites by email to our own accept page", async () => {
    const res = await auth("/organization/invite-member", {
      cookie: owner.cookie,
      body: { email: "member@example.com", role: "member", organizationId: agencyId },
    });
    expect(res.status).toBe(200);
    expect(mail.some((m) => m.includes(`${BASE}/accept-invitation/`))).toBe(true);
    expect(mail.some((m) => m.includes("/orgs/invites/"))).toBe(false);
  });

  it("hides other members' emails from a plain member, as the inherited auth did", async () => {
    const member = await signUpAndIn("member@example.com", "Member");
    const invitations = await client(member.cookie).listUserInvitations();
    expect(invitations).toHaveLength(1);
    const accepted = await auth("/organization/accept-invitation", {
      cookie: member.cookie,
      body: { invitationId: invitations[0].id },
    });
    expect(accepted.status).toBe(200);

    const asMember = await client(member.cookie).listMembers({ organizationId: agencyId });
    const emails = Object.fromEntries(
      asMember.members.map((m: { userId: string; user: { email: string | null } }) => [
        m.userId,
        m.user.email,
      ]),
    );
    expect(emails[member.userId]).toBe("member@example.com");
    expect(emails[owner.userId]).toBeNull();

    const asOwner = await client(owner.cookie).listMembers({ organizationId: agencyId });
    expect(asOwner.members.map((m: { user: { email: string } }) => m.user.email).sort()).toEqual([
      "member@example.com",
      "owner@example.com",
    ]);

    const direct = await auth(`/organization/list-members?organizationId=${agencyId}`, {
      cookie: member.cookie,
    });
    expect(direct.status).toBe(403);

    await expect(
      client(member.cookie).deleteOrganization({ organizationId: agencyId }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("honours a session row from another instance with the same secret, not a different one", async () => {
    const token = randomUUID().replace(/-/g, "");
    await db.insert(schema.session).values({
      id: randomUUID(),
      token,
      userId: owner.userId,
      expiresAt: new Date(Date.now() + 86_400_000),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    const cookieFor = (secret: string) =>
      `__Secure-better-auth.session_token=${encodeURIComponent(
        `${token}.${createHmac("sha256", secret).update(token).digest("base64")}`,
      )}`;
    const good = await client(cookieFor(SECRET)).getContext();
    expect(good.userId).toBe(owner.userId);
    const bad = await client(cookieFor("another-secret-0123456789abcdef0123")).getContext();
    expect(bad.userId).toBeNull();
  });
});
