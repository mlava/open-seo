import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { serpapiConnections } from "@/db/schema";

async function getByProjectId(projectId: string) {
  const rows = await db
    .select()
    .from(serpapiConnections)
    .where(eq(serpapiConnections.projectId, projectId))
    .limit(1);
  return rows[0] ?? null;
}

async function upsert(input: {
  projectId: string;
  organizationId: string;
  /** Already encrypted — this layer never sees the plaintext. */
  apiKeyEncrypted: string;
  keyHint: string;
  connectedByUserId: string;
}): Promise<void> {
  await db
    .insert(serpapiConnections)
    .values({ id: crypto.randomUUID(), ...input })
    .onConflictDoUpdate({
      target: serpapiConnections.projectId,
      set: {
        organizationId: input.organizationId,
        apiKeyEncrypted: input.apiKeyEncrypted,
        keyHint: input.keyHint,
        connectedByUserId: input.connectedByUserId,
        updatedAt: sql`(current_timestamp)`,
      },
    });
}

async function deleteByProjectId(projectId: string): Promise<void> {
  await db
    .delete(serpapiConnections)
    .where(eq(serpapiConnections.projectId, projectId));
}

export const SerpApiConnectionRepository = {
  getByProjectId,
  upsert,
  deleteByProjectId,
};
