import * as React from "react";
import { CheckCircle2, Eye, EyeOff, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import type { PowerBiConnector } from "@/lib/types";

interface FormState {
  name: string;
  clientId: string;
  tenantId: string;
  clientSecret: string;
}

const emptyForm: FormState = { name: "POWER BI ONLINE", clientId: "", tenantId: "", clientSecret: "" };

export function IntegrationsPage() {
  const { push } = useToast();
  const [connector, setConnector] = React.useState<PowerBiConnector | null>(null);
  const [form, setForm] = React.useState<FormState>(emptyForm);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [testing, setTesting] = React.useState(false);
  const [showSecret, setShowSecret] = React.useState(false);

  async function loadConnector() {
    setLoading(true);
    try {
      const result = await apiFetch<PowerBiConnector | null>("/admin/integrations/powerbi");
      setConnector(result);
      if (result) {
        setForm({ name: result.name, clientId: result.client_id, tenantId: result.tenant_id, clientSecret: "" });
      }
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao carregar o conector", "error");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    loadConnector();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await apiFetch<PowerBiConnector>("/admin/integrations/powerbi", {
        method: "PUT",
        body: {
          name: form.name,
          client_id: form.clientId,
          tenant_id: form.tenantId,
          client_secret: form.clientSecret || null,
        },
      });
      setConnector(result);
      setForm((f) => ({ ...f, clientSecret: "" }));
      setShowSecret(false);
      push("Conector atualizado com sucesso");
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao salvar o conector", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleTest() {
    setTesting(true);
    try {
      const result = await apiFetch<{ success: boolean; message: string }>(
        "/admin/integrations/powerbi/test",
        { method: "POST" }
      );
      push(result.message, result.success ? "success" : "error");
      await loadConnector();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao testar a conexao", "error");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold">Integracoes</h2>
        <p className="text-sm text-muted-foreground">
          Configure o Service Principal usado para embedar os relatorios do Power BI.
        </p>
      </div>

      <Card className="max-w-xl">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Editar Conector</CardTitle>
            {!loading &&
              (connector?.is_connected ? (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Power BI conectado
                </Badge>
              ) : (
                <Badge variant="outline" className="gap-1">
                  <XCircle className="h-3.5 w-3.5" />
                  Nao conectado
                </Badge>
              ))}
          </div>
          <CardDescription>Escolher o Conector: Power BI Online</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="connector-name">Nome da Conexao</Label>
              <Input
                id="connector-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="connector-client-id">Client ID (Application ID)</Label>
              <Input
                id="connector-client-id"
                value={form.clientId}
                onChange={(e) => setForm((f) => ({ ...f, clientId: e.target.value }))}
                required
              />
              <p className="text-xs text-muted-foreground">ID do aplicativo registrado no Entra ID</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="connector-tenant-id">Tenant ID</Label>
              <Input
                id="connector-tenant-id"
                value={form.tenantId}
                onChange={(e) => setForm((f) => ({ ...f, tenantId: e.target.value }))}
                required
              />
              <p className="text-xs text-muted-foreground">ID do diretorio (tenant)</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="connector-secret">Client Secret</Label>
              <div className="relative">
                <Input
                  id="connector-secret"
                  type={showSecret ? "text" : "password"}
                  placeholder={connector?.has_secret ? "•••••••••••••••••••• (manter atual)" : "Segredo do aplicativo"}
                  value={form.clientSecret}
                  onChange={(e) => setForm((f) => ({ ...f, clientSecret: e.target.value }))}
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  onClick={() => setShowSecret((s) => !s)}
                  tabIndex={-1}
                >
                  {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {connector?.has_secret
                  ? "Deixe em branco para manter o segredo ja salvo, ou digite um novo pra substituir."
                  : "Segredo do aplicativo"}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTest}
                disabled={testing || !connector}
              >
                {testing ? "Testando..." : "Testar Conexao"}
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
