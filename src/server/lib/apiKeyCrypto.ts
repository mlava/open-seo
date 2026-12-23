import { symmetricDecrypt, symmetricEncrypt } from "better-auth/crypto";
import { getAuth } from "@/lib/auth";
import { AppError } from "@/server/lib/errors";

/**
 * At-rest protection for provider API keys stored per project.
 *
 * Same key and helper that protect the OAuth tokens in `account`
 * (`BETTER_AUTH_SECRET` via `ctx.secretConfig`), so a deployment that can read
 * one can read the other and there is no second secret to rotate. Unlike the
 * token columns this is NOT gated on `account.encryptOAuthTokens`: that flag
 * is about Better Auth's own table, and these keys grant account access without
 * expiring, so they are always encrypted.
 */

/** Same value selfHostedOAuth passes to symmetricEncrypt — better-auth widens
 *  it beyond `string`, so the type is inferred rather than narrowed here. */
async function getKey() {
  const ctx = await getAuth().$context;
  return ctx.secretConfig;
}

export async function encryptApiKey(apiKey: string): Promise<string> {
  return symmetricEncrypt({ key: await getKey(), data: apiKey });
}

/**
 * Throws rather than returning null: a stored key that will not decrypt is a
 * broken connection (usually BETTER_AUTH_SECRET having changed since it was
 * saved), and carrying on without it would hide the real cause.
 */
export async function decryptApiKey(
  stored: string,
  unreadableMessage: string,
): Promise<string> {
  try {
    return await symmetricDecrypt({ key: await getKey(), data: stored });
  } catch {
    // Never rethrow the original: a crypto error can carry fragments of the
    // ciphertext.
    throw new AppError("CONFLICT", unreadableMessage);
  }
}
