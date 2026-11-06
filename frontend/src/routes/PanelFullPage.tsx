import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PowerBiPanel } from "@/components/PowerBiPanel";
import { apiFetch } from "@/lib/api";
import type { DashboardPanel, MyDashboard } from "@/lib/types";

export function PanelFullPage() {
  const { panelId } = useParams<{ panelId: string }>();
  const [panel, setPanel] = React.useState<DashboardPanel | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiFetch<MyDashboard>("/me/dashboard")
      .then((data) => setPanel(data.panels.find((p) => p.id === panelId) ?? null))
      .finally(() => setLoading(false));
  }, [panelId]);

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900">
      <img
        src="/brand/logo-full.png"
        alt=""
        className="pointer-events-none absolute -right-24 -top-24 w-[560px] max-w-none object-contain opacity-10"
      />
      <img
        src="/brand/logo-full.png"
        alt=""
        className="pointer-events-none absolute -bottom-32 -left-24 w-[420px] max-w-none object-contain opacity-10"
      />

      <div className="relative flex min-h-screen flex-col">
        <header className="flex h-16 items-center gap-3 px-6">
          <Button asChild variant="outline" size="sm" className="bg-white/90 hover:bg-white">
            <Link to="/">
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Link>
          </Button>
          {panel && <h1 className="text-lg font-semibold text-white">{panel.name}</h1>}
        </header>

        <main className="flex flex-1 items-center justify-center p-6">
          {!loading && panel && (
            <div className="w-full max-w-6xl overflow-hidden rounded-xl bg-card p-4 shadow-2xl">
              {panel.has_embed ? (
                <PowerBiPanel panelId={panel.id} name={panel.name} fullHeight />
              ) : (
                <div className="flex h-[70vh] items-center justify-center text-muted-foreground">
                  Visual do Power BI aparecera aqui
                </div>
              )}
            </div>
          )}

          {!loading && !panel && (
            <p className="rounded-lg bg-card px-6 py-4 text-sm text-muted-foreground shadow-lg">
              Painel nao encontrado ou sem acesso.
            </p>
          )}
        </main>
      </div>
    </div>
  );
}
