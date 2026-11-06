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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import {
  ACTION_LABELS,
  ACTION_ORDER,
  RESOURCE_LABELS,
  RESOURCE_ORDER,
  parsePermissionCode,
  permissionLabel,
} from "@/lib/permissions";
import type { Permission, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

interface RoleFormState {
  id: string | null;
  name: string;
  description: string;
  permissionIds: string[];
}

const emptyForm: RoleFormState = { id: null, name: "", description: "", permissionIds: [] };

function PermissionMatrix({
  permissions,
  selected,
  onChange,
}: {
  permissions: Permission[];
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const byResourceAction = React.useMemo(() => {
    const map = new Map<string, Permission>();
    for (const permission of permissions) {
      map.set(permission.code, permission);
    }
    return map;
  }, [permissions]);

  const resources = RESOURCE_ORDER.filter((resource) =>
    permissions.some((p) => parsePermissionCode(p.code).resource === resource)
  );

  function toggle(permission: Permission | undefined) {
    if (!permission) return;
    if (selected.includes(permission.id)) {
      onChange(selected.filter((id) => id !== permission.id));
    } else {
      onChange([...selected, permission.id]);
    }
  }

  return (
    <div className="overflow-x-auto rounded-md border border-input">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="px-3 py-2 text-left font-medium text-muted-foreground">Recurso</th>
            {ACTION_ORDER.map((action) => (
              <th key={action} className="px-3 py-2 text-center font-medium text-muted-foreground">
                {ACTION_LABELS[action]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {resources.map((resource) => (
            <tr key={resource} className="border-b border-border last:border-0">
              <td className="px-3 py-2 font-medium">{RESOURCE_LABELS[resource]}</td>
              {ACTION_ORDER.map((action) => {
                const permission = byResourceAction.get(`${resource}.${action}`);
                return (
                  <td key={action} className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      disabled={!permission}
                      className={cn(
                        "h-4 w-4 rounded border-input text-primary focus:ring-ring",
                        !permission && "opacity-30"
                      )}
                      checked={!!permission && selected.includes(permission.id)}
                      onChange={() => toggle(permission)}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RolesPage() {
  const { push } = useToast();
  const [roles, setRoles] = React.useState<Role[]>([]);
  const [permissions, setPermissions] = React.useState<Permission[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [form, setForm] = React.useState<RoleFormState>(emptyForm);
  const [saving, setSaving] = React.useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [rolesData, permissionsData] = await Promise.all([
        apiFetch<Role[]>("/admin/roles"),
        apiFetch<Permission[]>("/admin/roles/permissions/catalog"),
      ]);
      setRoles(rolesData);
      setPermissions(permissionsData);
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao carregar papeis", "error");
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

  function openEdit(role: Role) {
    setForm({
      id: role.id,
      name: role.name,
      description: role.description ?? "",
      permissionIds: role.permissions.map((p) => p.id),
    });
    setDialogOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (form.id) {
        await apiFetch(`/admin/roles/${form.id}`, {
          method: "PATCH",
          body: { name: form.name, description: form.description || null },
        });
        await apiFetch(`/admin/roles/${form.id}/permissions`, {
          method: "POST",
          body: { permission_ids: form.permissionIds },
        });
        push("Papel atualizado com sucesso");
      } else {
        await apiFetch("/admin/roles", {
          method: "POST",
          body: {
            name: form.name,
            description: form.description || null,
            permission_ids: form.permissionIds,
          },
        });
        push("Papel criado com sucesso");
      }
      setDialogOpen(false);
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao salvar papel", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(role: Role) {
    if (!confirm(`Remover o papel "${role.name}"?`)) return;
    try {
      await apiFetch(`/admin/roles/${role.id}`, { method: "DELETE" });
      push("Papel removido");
      await loadData();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao remover papel", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Papeis de acesso</h2>
          <p className="text-sm text-muted-foreground">Defina papeis e as permissoes que eles concedem.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Novo papel
        </Button>
      </div>

      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Descricao</TableHead>
              <TableHead>Permissoes</TableHead>
              <TableHead className="w-24">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loading &&
              roles.map((role) => (
                <TableRow key={role.id}>
                  <TableCell className="font-medium">{role.name}</TableCell>
                  <TableCell className="text-muted-foreground">{role.description ?? "-"}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {role.permissions.map((p) => (
                        <Badge key={p.id} variant="secondary">
                          {permissionLabel(p.code)}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(role)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(role)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        {!loading && roles.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">Nenhum papel cadastrado ainda.</p>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{form.id ? "Editar papel" : "Novo papel"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="role-name">Nome</Label>
              <Input
                id="role-name"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-description">Descricao</Label>
              <Input
                id="role-description"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Permissoes</Label>
              <PermissionMatrix
                permissions={permissions}
                selected={form.permissionIds}
                onChange={(ids) => setForm((f) => ({ ...f, permissionIds: ids }))}
              />
            </div>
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
