import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { SerpApiKeyService } from "@/server/features/ai-citation-tracking/SerpApiKeyService";
import { requireProjectContext } from "@/serverFunctions/middleware";

const projectScopedSchema = z.object({ projectId: z.string().min(1) });
const saveKeySchema = projectScopedSchema.extend({
  apiKey: z.string().trim().min(16).max(256),
});

export const getSerpApiKeyStatus = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(projectScopedSchema)
  .handler(({ context }) => SerpApiKeyService.getStatus(context.projectId));

export const saveSerpApiKey = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(saveKeySchema)
  .handler(async ({ data, context }) => {
    await SerpApiKeyService.saveKey({
      projectId: context.projectId,
      organizationId: context.organizationId,
      userId: context.userId,
      apiKey: data.apiKey,
    });
    return { saved: true as const };
  });

export const removeSerpApiKey = createServerFn({ method: "POST" })
  .middleware(requireProjectContext)
  .validator(projectScopedSchema)
  .handler(async ({ context }) => {
    await SerpApiKeyService.removeKey(context.projectId);
    return { removed: true as const };
  });
