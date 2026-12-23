import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { getStandardErrorMessage } from "@/client/lib/error-messages";
import {
  ConnectedState,
  IntegrationCard,
} from "@/client/features/integrations/integrationCardParts";
import {
  getSerpApiKeyStatus,
  removeSerpApiKey,
  saveSerpApiKey,
} from "@/serverFunctions/serpapi";

/** Optional per-project SerpApi key, overriding the instance's SERPAPI_KEY. */
export function SerpApiKeyCard({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = React.useState(false);
  const [apiKey, setApiKey] = React.useState("");

  const statusKey = ["serpApiKey", projectId];
  const statusQuery = useQuery({
    queryKey: statusKey,
    queryFn: () => getSerpApiKeyStatus({ data: { projectId } }),
  });
  const keyHint = statusQuery.data?.keyHint ?? null;

  const closeAndRefresh = () => {
    setEditing(false);
    setApiKey("");
    void queryClient.invalidateQueries({ queryKey: statusKey });
    void queryClient.invalidateQueries({
      queryKey: ["aiCitationTracking", projectId],
    });
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      saveSerpApiKey({ data: { projectId, apiKey: apiKey.trim() } }),
    onSuccess: () => {
      toast.success("SerpApi key saved");
      closeAndRefresh();
    },
    onError: (error) => toast.error(getStandardErrorMessage(error)),
  });

  const removeMutation = useMutation({
    mutationFn: () => removeSerpApiKey({ data: { projectId } }),
    onSuccess: () => {
      toast.success("SerpApi key removed");
      closeAndRefresh();
    },
    onError: (error) => toast.error(getStandardErrorMessage(error)),
  });

  return (
    <IntegrationCard
      title="SerpApi key"
      status={
        statusQuery.data ? (keyHint ? "connected" : "disconnected") : undefined
      }
    >
      {statusQuery.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-base-content/50">
          <span className="loading loading-spinner loading-sm" />
          Checking…
        </div>
      ) : statusQuery.isError ? (
        <p className="text-sm text-error">
          {getStandardErrorMessage(statusQuery.error)}
        </p>
      ) : keyHint && !editing ? (
        <ConnectedState
          glyph={<KeyRound className="size-[18px] text-base-content/70" />}
          changeLabel="Change key"
          siteUrl={`••••${keyHint}`}
          connectedByEmail={null}
          onChange={() => setEditing(true)}
          onDisconnect={() => removeMutation.mutate()}
          disconnecting={removeMutation.isPending}
        />
      ) : (
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!saveMutation.isPending) saveMutation.mutate();
          }}
        >
          <p className="text-sm text-base-content/70">
            Used by AI Citation Tracking for Google AI Overview, Google AI Mode
            and Bing Copilot. Searches for this project are billed to this key.{" "}
            {statusQuery.data?.sharedKeyAvailable
              ? "Without one, the project uses the shared key."
              : "No shared key is set, so these are off until you add one."}
          </p>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">API key</span>
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              className="input input-bordered w-full font-mono text-xs"
            />
            <span className="text-xs text-base-content/50">
              Checked with SerpApi, then stored encrypted.
            </span>
          </label>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={apiKey.trim().length < 16 || saveMutation.isPending}
            >
              {saveMutation.isPending ? "Saving…" : "Save"}
            </button>
            {keyHint ? (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditing(false);
                  setApiKey("");
                }}
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      )}
    </IntegrationCard>
  );
}
