import { decryptApiKey, encryptApiKey } from "@/server/lib/apiKeyCrypto";

export const encryptBingApiKey = encryptApiKey;

export async function decryptBingApiKey(stored: string): Promise<string> {
  return decryptApiKey(
    stored,
    "This project's stored Bing API key could not be read. Re-enter it to reconnect.",
  );
}
