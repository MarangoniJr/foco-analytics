import * as React from "react";
import { PowerBIEmbed } from "powerbi-client-react";
import { models, Report } from "powerbi-client";
import { AlertCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { apiFetch, ApiError } from "@/lib/api";
import type { EmbedConfig } from "@/lib/types";

interface PowerBiPanelProps {
  panelId: string;
  name: string;
  fullHeight?: boolean;
}

export function PowerBiPanel({ panelId, name, fullHeight }: PowerBiPanelProps) {
  const [config, setConfig] = React.useState<EmbedConfig | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const reportRef = React.useRef<Report | null>(null);

  const heightClass = fullHeight ? "h-[75vh]" : "h-80";

  const loadEmbed = React.useCallback(async () => {
    try {
      const result = await apiFetch<EmbedConfig>(`/me/panels/${panelId}/embed`);
      setConfig(result);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Nao foi possivel carregar o relatorio");
    }
  }, [panelId]);

  React.useEffect(() => {
    loadEmbed();
  }, [loadEmbed]);

  async function handleTokenExpired() {
    const result = await apiFetch<EmbedConfig>(`/me/panels/${panelId}/embed`).catch(() => null);
    if (result?.access_token && reportRef.current) {
      await reportRef.current.setAccessToken(result.access_token);
      setConfig(result);
    }
  }

  if (error) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 text-destructive",
          heightClass
        )}
      >
        <AlertCircle className="h-6 w-6" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (!config) {
    return (
      <div className={cn("flex items-center justify-center rounded-md border border-border", heightClass)}>
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (config.embed_type === "public") {
    return (
      <div className={cn("overflow-hidden rounded-md border border-border", heightClass)}>
        <iframe
          title={name}
          src={config.embed_url}
          className="h-full w-full"
          frameBorder={0}
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className={cn("overflow-hidden rounded-md border border-border", heightClass)}>
      <PowerBIEmbed
        embedConfig={{
          type: "report",
          embedUrl: config.embed_url,
          accessToken: config.access_token ?? "",
          tokenType: models.TokenType.Embed,
          settings: {
            navContentPaneEnabled: false,
            filterPaneEnabled: false,
          },
        }}
        eventHandlers={
          new Map([
            ["tokenExpired", () => void handleTokenExpired()],
            ["error", (event?: unknown) => console.error(`Erro ao embedar o painel "${name}":`, event)],
          ])
        }
        getEmbeddedComponent={(embedded) => {
          reportRef.current = embedded as Report;
        }}
        cssClassName="h-full w-full"
      />
    </div>
  );
}
