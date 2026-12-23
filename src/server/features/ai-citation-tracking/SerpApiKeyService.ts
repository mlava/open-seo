import { decryptApiKey, encryptApiKey } from "@/server/lib/apiKeyCrypto";
import { AppError } from "@/server/lib/errors";
import { getOptionalEnvValue } from "@/server/lib/runtime-env";
import { SerpApiConnectionRepository } from "./SerpApiConnectionRepository";
import { checkSerpApiKey } from "./serpapiClient";

/** What settings may know about the key. Never includes the key itself. */
async function getStatus(projectId: string) {
  const [connection, sharedKey] = await Promise.all([
    SerpApiConnectionRepository.getByProjectId(projectId),
    getOptionalEnvValue("SERPAPI_KEY"),
  ]);
  return {
    keyHint: connection?.keyHint ?? null,
    sharedKeyAvailable: Boolean(sharedKey),
  };
}

async function hasProjectKey(projectId: string): Promise<boolean> {
  return Boolean(await SerpApiConnectionRepository.getByProjectId(projectId));
}

/**
 * The project's own key, else the shared secret. A project key that cannot be
 * decrypted throws instead of falling back: silently billing another account
 * is the outcome per-project keys exist to prevent.
 */
async function resolveKey(projectId: string): Promise<string | undefined> {
  const connection =
    await SerpApiConnectionRepository.getByProjectId(projectId);
  if (!connection) return getOptionalEnvValue("SERPAPI_KEY");
  return decryptApiKey(
    connection.apiKeyEncrypted,
    "This project's stored SerpApi key could not be read. Re-enter it in project settings.",
  );
}

async function saveKey(input: {
  projectId: string;
  organizationId: string;
  userId: string;
  apiKey: string;
}): Promise<void> {
  const check = await checkSerpApiKey(input.apiKey);
  if (check === "invalid")
    throw new AppError("VALIDATION_ERROR", "SerpApi rejected that API key");
  if (check === "unavailable")
    throw new AppError(
      "VALIDATION_ERROR",
      "Could not reach SerpApi to check that key. Try again shortly.",
    );
  await SerpApiConnectionRepository.upsert({
    projectId: input.projectId,
    organizationId: input.organizationId,
    apiKeyEncrypted: await encryptApiKey(input.apiKey),
    keyHint: input.apiKey.slice(-4),
    connectedByUserId: input.userId,
  });
}

export const SerpApiKeyService = {
  getStatus,
  hasProjectKey,
  resolveKey,
  saveKey,
  removeKey: SerpApiConnectionRepository.deleteByProjectId,
};
