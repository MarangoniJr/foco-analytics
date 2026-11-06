import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import type { CompanySummary, Panel } from "@/lib/types";

interface PanelFormState {
  id: string | null;
  name: string;
  description: string;
  is_active: boolean;
  publicEmbedUrl: string;
  workspaceId: string;
  reportId: string;
  companyIds: string[];
}

const emptyForm: PanelFormState = {
  id: null,
  name: "",
  description: "",
  is_active: true,
  publicEmbedUrl: "",
  workspaceId: "",
  reportId: "",
  companyIds: [],
};

export function PanelsPage() {
  const { push } = useToast();
  const [panels, setPanels] = React.useState<Panel[]>([]);
  const [companies, setCompanies] = React.useState<CompanySummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<PanelFormState>(emptyForm);
  const [saving, setSaving] = React.useState(false);

  async function loadData() {
    setLoading(true);
    try {
      setPanels(await apiFetch<Panel[]>("/admin/panels"));
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao carregar paineis", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadCompanies() {
    try {
      setCompanies(await apiFetch<CompanySummary[]>("/admin/companies"));
    } catch {
      // usuario sem permissao de ver empresas ainda pode gerenciar paineis;
      // nesse caso o seletor de empresas fica vazio.
    }
  }

  React.useEffect(() => {
    loadData();
    loadCompanies();
  }, []);

  function openCreate() {
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(panel: Panel) {
    setForm({
      id: panel.id,
      name: panel.name,
      description: panel.description ?? "",
      is_active: panel.is_active,
      publicEmbedUrl: panel.public_embed_url ?? "",
      workspaceId: panel.workspace_id ?? "",
      reportId: panel.report_id ?? "",
      companyIds: panel.companies.map((c) => c.id),
    });
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      let panelId = form.id;
      if (panelId) {
        await apiFetch(`/admin/panels/${panelId}`, {
          method: "PATCH",
          body: {
            name: form.name,
            description: form.description || null,
            is_active: form.is_active,
            public_embed_url: form.publicEmbedUrl || null,
            workspace_id: form.workspaceId || null,
            report_id: form.reportId || null,
          },
        });
        push("Painel atualizado com sucesso");
      } else {
        const created = await apiFetch<Panel>("/admin/panels", {
          method: "POST",
          body: {
            name: form.name,
            description: form.description || null,
            public_embed_url: form.publicEmbedUrl || null,
            workspace_id: form.workspaceId || null,
            report_id: form.reportId || null,
          },
        });
        panelId = created.id;
        push("Painel criado com sucesso");
      }
      await apiFetch(`/admin/panels/${panelId}/companies`, {
        method: "POST",
        body: { company_ids: form.companyIds },
      });
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao salvar painel", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(panel: Panel) {
    if (!confirm(`Remover o painel "${panel.name}"?`)) return;
    try {
      await apiFetch(`/admin/panels/${panel.id}`, { method: "DELETE" });
      push("Painel removido");
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao remover painel", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Paineis</h2>
          <p className="text-sm text-muted-foreground">
            Catalogo de paineis/relatorios que podem ser liberados para cada empresa.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Novo painel
        </Button>
      </div>

      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Descricao</TableHead>
              <TableHead>Power BI</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-24">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loading &&
              panels.map((panel) => (
                <TableRow key={panel.id}>
                  <TableCell className="font-medium">{panel.name}</TableCell>
                  <TableCell className="text-muted-foreground">{panel.description ?? "-"}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        panel.public_embed_url || (panel.workspace_id && panel.report_id)
                          ? "success"
                          : "outline"
                      }
                    >
                      {panel.public_embed_url
                        ? "Link publico"
                        : panel.workspace_id && panel.report_id
                          ? "Service Principal"
                          : "Ficticio"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={panel.is_active ? "success" : "outline"}>
                      {panel.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(panel)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(panel)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        {!loading && panels.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">Nenhum painel cadastrado ainda.</p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar painel" : "Novo painel"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="panel-name">Nome</Label>
              <Input
                id="panel-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="panel-description">Descricao</Label>
              <Input
                id="panel-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Empresa(s) com acesso</Label>
              <MultiSelect
                options={companies.map((c) => ({ value: c.id, label: c.name }))}
                selected={form.companyIds}
                onChange={(ids) => setForm((f) => ({ ...f, companyIds: ids }))}
                placeholder="Nenhuma empresa cadastrada"
              />
              <p className="text-xs text-muted-foreground">
                Usuarios atrelados a estas empresas vao ver este painel na aba Dashboards.
              </p>
            </div>
            <div className="space-y-2 rounded-md border border-border p-3">
              <Label htmlFor="panel-public-url">Link ou HTML do "Publicar na Web" (Power BI)</Label>
              <Input
                id="panel-public-url"
                placeholder="Cole o link ou o codigo <iframe> inteiro"
                value={form.publicEmbedUrl}
                onChange={(e) => setForm((f) => ({ ...f, publicEmbedUrl: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Opcao mais simples: no relatorio, Arquivo → Publicar na Web → copie o link OU o
                codigo "HTML a ser colado em um site" (pode colar os dois formatos, o sistema
                extrai a URL automaticamente). Nao precisa de workspace do Fabric nem do conector
                configurado. Se preenchido, tem prioridade sobre o Workspace/Report ID abaixo.
              </p>
            </div>
            <div className="space-y-2 rounded-md border border-border p-3">
              <Label htmlFor="panel-workspace">Workspace ID (Power BI / Fabric)</Label>
              <Input
                id="panel-workspace"
                placeholder="Opcional — usa o conector configurado em Integracoes"
                value={form.workspaceId}
                onChange={(e) => setForm((f) => ({ ...f, workspaceId: e.target.value }))}
              />
              <Label htmlFor="panel-report">Report ID</Label>
              <Input
                id="panel-report"
                placeholder="Opcional"
                value={form.reportId}
                onChange={(e) => setForm((f) => ({ ...f, reportId: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">
                Ache os dois na URL do relatorio em app.powerbi.com: .../groups/
                <strong>workspaceId</strong>/reports/<strong>reportId</strong>/... — exige um
                workspace Premium/Fabric e o conector em Integracoes.
              </p>
            </div>
            {form.id && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                Painel ativo
              </label>
            )}
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
