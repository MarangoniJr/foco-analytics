import * as React from "react";
import { LayoutGrid, Pencil, Plus, Trash2 } from "lucide-react";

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
import type { Company, Menu, Panel } from "@/lib/types";

interface CompanyFormState {
  id: string | null;
  name: string;
  document: string;
  is_active: boolean;
}

const emptyForm: CompanyFormState = { id: null, name: "", document: "", is_active: true };

export function CompaniesPage() {
  const { push } = useToast();
  const [companies, setCompanies] = React.useState<Company[]>([]);
  const [panels, setPanels] = React.useState<Panel[]>([]);
  const [menus, setMenus] = React.useState<Menu[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<CompanyFormState>(emptyForm);
  const [saving, setSaving] = React.useState(false);

  const [accessCompany, setAccessCompany] = React.useState<Company | null>(null);
  const [accessPanelIds, setAccessPanelIds] = React.useState<string[]>([]);
  const [accessMenuIds, setAccessMenuIds] = React.useState<string[]>([]);
  const [savingAccess, setSavingAccess] = React.useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [companiesData, panelsData, menusData] = await Promise.all([
        apiFetch<Company[]>("/admin/companies"),
        apiFetch<Panel[]>("/admin/panels"),
        apiFetch<Menu[]>("/admin/menus"),
      ]);
      setCompanies(companiesData);
      setPanels(panelsData);
      setMenus(menusData);
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao carregar empresas", "error");
    } finally {
      setLoading(false);
    }
  }

  React.useEffect(() => {
    loadData();
  }, []);

  function openCreate() {
    setForm(emptyForm);
    setDialogOpen(true);
  }

  function openEdit(company: Company) {
    setForm({
      id: company.id,
      name: company.name,
      document: company.document ?? "",
      is_active: company.is_active,
    });
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (form.id) {
        await apiFetch(`/admin/companies/${form.id}`, {
          method: "PATCH",
          body: { name: form.name, document: form.document || null, is_active: form.is_active },
        });
        push("Empresa atualizada com sucesso");
      } else {
        await apiFetch("/admin/companies", {
          method: "POST",
          body: { name: form.name, document: form.document || null },
        });
        push("Empresa criada com sucesso");
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao salvar empresa", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(company: Company) {
    if (!confirm(`Remover a empresa "${company.name}"? Usuarios atrelados ficarao sem empresa.`)) return;
    try {
      await apiFetch(`/admin/companies/${company.id}`, { method: "DELETE" });
      push("Empresa removida");
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao remover empresa", "error");
    }
  }

  function openAccess(company: Company) {
    setAccessCompany(company);
    setAccessPanelIds(company.panels.map((p) => p.id));
    setAccessMenuIds(company.menus.map((m) => m.id));
  }

  async function handleAccessSave(e: React.FormEvent) {
    e.preventDefault();
    if (!accessCompany) return;
    setSavingAccess(true);
    try {
      await apiFetch(`/admin/companies/${accessCompany.id}/panels`, {
        method: "POST",
        body: { panel_ids: accessPanelIds },
      });
      await apiFetch(`/admin/companies/${accessCompany.id}/menus`, {
        method: "POST",
        body: { menu_ids: accessMenuIds },
      });
      push("Acesso da empresa atualizado");
      setAccessCompany(null);
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao atualizar acesso", "error");
    } finally {
      setSavingAccess(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Empresas</h2>
          <p className="text-sm text-muted-foreground">
            Cada empresa e um cliente externo. Usuarios atrelados a ela so veem os paineis e menus
            liberados aqui.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Nova empresa
        </Button>
      </div>

      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Documento</TableHead>
              <TableHead>Paineis liberados</TableHead>
              <TableHead>Menus liberados</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-32">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loading &&
              companies.map((company) => (
                <TableRow key={company.id}>
                  <TableCell className="font-medium">{company.name}</TableCell>
                  <TableCell className="text-muted-foreground">{company.document ?? "-"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {company.panels.map((p) => (
                        <Badge key={p.id} variant="secondary">
                          {p.name}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {company.menus.map((m) => (
                        <Badge key={m.id} variant="outline">
                          {m.label}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={company.is_active ? "success" : "outline"}>
                      {company.is_active ? "Ativa" : "Inativa"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Gerenciar acesso"
                        onClick={() => openAccess(company)}
                      >
                        <LayoutGrid className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(company)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(company)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        {!loading && companies.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">Nenhuma empresa cadastrada ainda.</p>
        )}
      </div>

      {/* Criar/editar empresa */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar empresa" : "Nova empresa"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="company-name">Nome</Label>
              <Input
                id="company-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="company-document">CNPJ / documento</Label>
              <Input
                id="company-document"
                value={form.document}
                onChange={(e) => setForm((f) => ({ ...f, document: e.target.value }))}
              />
            </div>
            {form.id && (
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                  checked={form.is_active}
                  onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                Empresa ativa (desativar bloqueia o login dos usuarios dela)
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

      {/* Gerenciar acesso (paineis/menus) */}
      <Dialog open={!!accessCompany} onOpenChange={(open) => !open && setAccessCompany(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Acesso de {accessCompany?.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleAccessSave} className="space-y-4">
            <div className="space-y-2">
              <Label>Paineis liberados</Label>
              <MultiSelect
                options={panels.map((p) => ({ value: p.id, label: p.name }))}
                selected={accessPanelIds}
                onChange={setAccessPanelIds}
                placeholder="Nenhum painel cadastrado"
              />
            </div>
            <div className="space-y-2">
              <Label>Menus liberados</Label>
              <MultiSelect
                options={menus.map((m) => ({ value: m.id, label: m.label }))}
                selected={accessMenuIds}
                onChange={setAccessMenuIds}
              />
            </div>
            <DialogFooter>
              <Button type="submit" disabled={savingAccess}>
                {savingAccess ? "Salvando..." : "Salvar acesso"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
