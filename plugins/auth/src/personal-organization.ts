import { and, asc, eq, exists, or, sql } from "drizzle-orm";
import type { Database } from "./db/layer";
import * as schema from "./db/schema";

const PERSONAL_METADATA_PATTERN = '"isPersonal"\\s*:\\s*true\\s*[,}\\]]';

export function parseJsonObject(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === "object") return value as Record<string, unknown>;
  if (typeof value !== "string" || !value) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function isPersonalOrganization(
  organization: { slug: string; metadata?: unknown } | null | undefined,
  userId: string,
): boolean {
  if (!organization) return false;
  if (parseJsonObject(organization.metadata)?.isPersonal === true) return true;
  return organization.slug === userId;
}

async function findPersonalOrganization(db: Database, userId: string) {
  const [organization] = await db
    .select()
    .from(schema.organization)
    .where(
      or(
        eq(schema.organization.slug, userId),
        and(
          sql`${schema.organization.metadata} ~ ${PERSONAL_METADATA_PATTERN}`,
          exists(
            db
              .select()
              .from(schema.member)
              .where(
                and(
                  eq(schema.member.userId, userId),
                  eq(schema.member.organizationId, schema.organization.id),
                ),
              ),
          ),
        ),
      ),
    )
    .orderBy(asc(schema.organization.createdAt), asc(schema.organization.id))
    .limit(1);
  return organization ?? null;
}

export async function ensurePersonalOrganization(
  db: Database,
  user: { id: string; name?: string | null },
) {
  if (await findPersonalOrganization(db, user.id)) return;
  const [personal] = await db
    .insert(schema.organization)
    .values({
      id: crypto.randomUUID(),
      name: user.name || "Personal",
      slug: user.id,
      logo: null,
      metadata: JSON.stringify({ isPersonal: true }),
      createdAt: new Date(),
    })
    .returning();
  if (!personal) throw new Error("Failed to create personal organization");
  await db.insert(schema.member).values({
    id: crypto.randomUUID(),
    userId: user.id,
    organizationId: personal.id,
    role: "owner",
    createdAt: new Date(),
  });
}

export async function rememberActiveOrganization(
  db: Database,
  session: { userId?: string; activeOrganizationId?: string | null },
) {
  if (!session.userId || !session.activeOrganizationId) return;
  await db
    .update(schema.user)
    .set({ lastActiveOrganizationId: session.activeOrganizationId })
    .where(eq(schema.user.id, session.userId));
}

export async function activateDefaultOrganization(
  db: Database,
  session: { id: string; userId: string; activeOrganizationId?: string | null },
) {
  if (session.activeOrganizationId) return;
  const preference = await db.query.user.findFirst({
    where: eq(schema.user.id, session.userId),
    columns: { lastActiveOrganizationId: true },
  });
  const preferred = preference?.lastActiveOrganizationId;
  const membership = preferred
    ? await db.query.member.findFirst({
        where: and(
          eq(schema.member.userId, session.userId),
          eq(schema.member.organizationId, preferred),
        ),
      })
    : undefined;
  const organizationId =
    membership?.organizationId ?? (await findPersonalOrganization(db, session.userId))?.id;
  if (!organizationId) return;
  await db
    .update(schema.session)
    .set({ activeOrganizationId: organizationId })
    .where(eq(schema.session.id, session.id));
}
