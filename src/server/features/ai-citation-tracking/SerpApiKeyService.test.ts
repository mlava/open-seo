import { beforeEach, describe, expect, it, vi } from "vitest";
import { SerpApiKeyService } from "./SerpApiKeyService";

const mocks = vi.hoisted(() => ({
  getByProjectId: vi.fn(),
  upsert: vi.fn(),
  decryptApiKey: vi.fn(),
  checkSerpApiKey: vi.fn(),
}));

vi.mock("./SerpApiConnectionRepository", () => ({
  SerpApiConnectionRepository: {
    getByProjectId: mocks.getByProjectId,
    upsert: mocks.upsert,
  },
}));
vi.mock("@/server/lib/apiKeyCrypto", () => ({
  encryptApiKey: async () => "cipher",
  decryptApiKey: mocks.decryptApiKey,
}));
vi.mock("@/server/lib/runtime-env", () => ({
  getOptionalEnvValue: async () => "shared-key",
}));
vi.mock("./serpapiClient", () => ({ checkSerpApiKey: mocks.checkSerpApiKey }));

const saveInput = {
  projectId: "p1",
  organizationId: "org1",
  userId: "u1",
  apiKey: "project-key-1234",
};

describe("SerpApiKeyService", () => {
  beforeEach(() => {
    mocks.getByProjectId.mockResolvedValue({ apiKeyEncrypted: "cipher" });
    mocks.decryptApiKey.mockResolvedValue("project-key");
  });

  it("prefers the project's key and otherwise uses the shared one", async () => {
    expect(await SerpApiKeyService.resolveKey("p1")).toBe("project-key");
    mocks.getByProjectId.mockResolvedValue(null);
    expect(await SerpApiKeyService.resolveKey("p2")).toBe("shared-key");
  });

  it("does not bill the shared key when the project's key is unreadable", async () => {
    mocks.decryptApiKey.mockRejectedValue(new Error("unreadable"));
    await expect(SerpApiKeyService.resolveKey("p1")).rejects.toThrow(
      "unreadable",
    );
  });

  it("stores only ciphertext and a four-character hint", async () => {
    mocks.checkSerpApiKey.mockResolvedValue("valid");
    await SerpApiKeyService.saveKey(saveInput);
    expect(mocks.upsert).toHaveBeenCalledWith({
      projectId: "p1",
      organizationId: "org1",
      apiKeyEncrypted: "cipher",
      keyHint: "1234",
      connectedByUserId: "u1",
    });
  });

  it.each(["invalid", "unavailable"])(
    "stores nothing when the key check is %s",
    async (check) => {
      mocks.checkSerpApiKey.mockResolvedValue(check);
      await expect(SerpApiKeyService.saveKey(saveInput)).rejects.toThrow();
      expect(mocks.upsert).not.toHaveBeenCalled();
    },
  );
});
