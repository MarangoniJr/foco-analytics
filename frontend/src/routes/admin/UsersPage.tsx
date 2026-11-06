import * as React from "react";
import { KeyRound, Plus, Power, PowerOff, Trash2 } from "lucide-react";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { apiFetch, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { CompanySummary, User } from "@/lib/types";

const NO_COMPANY = "none";

interface CreateFormState {
  email: string;
  fullName: string;
  password: string;
  companyId: string;
}

const emptyCreateForm: CreateFormState = {
  email: "",
  fullName: "",
  password: "",
  companyId: NO_COMPANY,
};

interface EditFormState {
  fullName: string;
  email: string;
  companyId: string;
}

export function UsersPage() {
  const { push } = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = React.useState<User[]>([]);
  const [companies, setCompanies] = React.useState<CompanySummary[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createForm, setCreateForm] = React.useState<CreateFormState>(emptyCreateForm);
  const [saving, setSaving] = React.useState(false);

  const [revealedPassword, setRevealedPassword] = React.useState<string | null>(null);

  const [editingUser, setEditingUser] = React.useState<User | null>(null);
  const [editForm, setEditForm] = React.useState<EditFormState | null>(null);

  async function loadUsers() {
    setLoading(true);
    try {
      setUsers(await apiFetch<User[]>("/admin/users"));
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao carregar usuarios", "error");
    } finally {
      setLoading(false);
    }
  }

  async function loadCompanies() {
    try {
      setCompanies(await apiFetch<CompanySummary[]>("/admin/companies"));
    } catch {
      // usuario sem permissao de ver empresas ainda pode gerenciar usuarios;
      // nesse caso o seletor de empresa fica vazio.
    }
  }

  React.useEffect(() => {
    loadUsers();
    loadCompanies();
  }, []);

  function openCreate() {
    setCreateForm(emptyCreateForm);
    setCreateOpen(true);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await apiFetch<{ user: User; temporary_password: string | null }>("/admin/users", {
        method: "POST",
        body: {
          email: createForm.email,
          full_name: createForm.fullName,
          password: createForm.password || null,
          company_id: createForm.companyId === NO_COMPANY ? null : createForm.companyId,
        },
      });
      setCreateOpen(false);
      push("Usuario criado com sucesso");
      if (result.temporary_password) {
        setRevealedPassword(result.temporary_password);
      }
      await loadUsers();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao criar usuario", "error");
    } finally {
      setSaving(false);
    }
  }

  function openEdit(user: User) {
    setEditingUser(user);
    setEditForm({
      fullName: user.full_name,
      email: user.email,
      companyId: user.company?.id ?? NO_COMPANY,
    });
  }

  async function handleEditSave(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser || !editForm) return;
    setSaving(true);
    try {
      await apiFetch(`/admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: {
          full_name: editForm.fullName,
          email: editForm.email,
          company_id: editForm.companyId === NO_COMPANY ? null : editForm.companyId,
        },
      });
      push("Usuario atualizado");
      setEditingUser(null);
      await loadUsers();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao atualizar usuario", "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: User) {
    try {
      await apiFetch(`/admin/users/${user.id}`, {
        method: "PATCH",
        body: { is_active: !user.is_active },
      });
      push(user.is_active ? "Usuario desativado" : "Usuario ativado");
      await loadUsers();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao atualizar status", "error");
    }
  }

  async function handleResetPassword(user: User) {
    if (!confirm(`Gerar nova senha temporaria para ${user.email}?`)) return;
    try {
      const result = await apiFetch<{ temporary_password: string }>(
        `/admin/users/${user.id}/reset-password`,
        { method: "POST" }
      );
      setRevealedPassword(result.temporary_password);
      push("Senha temporaria gerada");
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao redefinir senha", "error");
    }
  }

  async function handleDeleteUser(user: User) {
    if (
      !confirm(
        `Excluir permanentemente o usuario "${user.full_name}"? Esta acao nao pode ser desfeita.`
      )
    )
      return;
    try {
      await apiFetch(`/admin/users/${user.id}`, { method: "DELETE" });
      push("Usuario excluido");
      await loadUsers();
    } catch (err) {
      push(err instanceof ApiError ? err.message : "Erro ao excluir usuario", "error");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Usuarios</h2>
          <p className="text-sm text-muted-foreground">
            Cadastre usuarios e atrele cada um a uma empresa — eles so vao ver os dashboards
            liberados para ela.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Novo usuario
        </Button>
      </div>

      <div className="rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Empresa</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-32">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!loading &&
              users.map((user) => (
                <TableRow key={user.id} className="cursor-pointer" onClick={() => openEdit(user)}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      {user.full_name}
                      {user.is_superadmin && <Badge>admin</Badge>}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.email}</TableCell>
                  <TableCell>
                    {user.company ? (
                      <Badge variant={user.company.is_active ? "outline" : "destructive"}>
                        {user.company.name}
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">
                        {user.is_superadmin ? "—" : "Sem empresa"}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.is_active ? "success" : "outline"}>
                      {user.is_active ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Redefinir senha"
                        onClick={() => handleResetPassword(user)}
                      >
                        <KeyRound className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        title={user.is_active ? "Desativar" : "Ativar"}
                        onClick={() => toggleActive(user)}
                      >
                        {user.is_active ? (
                          <PowerOff className="h-4 w-4 text-destructive" />
                        ) : (
                          <Power className="h-4 w-4 text-emerald-600" />
                        )}
                      </Button>
                      {user.id !== currentUser?.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Excluir"
                          onClick={() => handleDeleteUser(user)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        {!loading && users.length === 0 && (
          <p className="p-6 text-center text-sm text-muted-foreground">Nenhum usuario cadastrado ainda.</p>
        )}
      </div>

      {/* Criar usuario */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo usuario</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="user-name">Nome completo</Label>
              <Input
                id="user-name"
                value={createForm.fullName}
                onChange={(e) => setCreateForm((f) => ({ ...f, fullName: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-email">Email</Label>
              <Input
                id="user-email"
                type="email"
                value={createForm.email}
                onChange={(e) => setCreateForm((f) => ({ ...f, email: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="user-password">Senha inicial (opcional)</Label>
              <Input
                id="user-password"
                type="text"
                placeholder="Deixe em branco para gerar automaticamente"
                value={createForm.password}
                onChange={(e) => setCreateForm((f) => ({ ...f, password: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground">Minimo 8 caracteres, com letras e numeros.</p>
            </div>
            <div className="space-y-2">
              <Label>Empresa</Label>
              <Select
                value={createForm.companyId}
                onValueChange={(value) => setCreateForm((f) => ({ ...f, companyId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma empresa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_COMPANY}>Nenhuma (usuario interno)</SelectItem>
                  {companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                O usuario so vai ver os dashboards liberados para esta empresa.
              </p>
            </div>
            <DialogFooter>
              <Button type="submit" disabled={saving}>
                {saving ? "Criando..." : "Criar usuario"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Editar usuario */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar {editingUser?.full_name}</DialogTitle>
          </DialogHeader>
          {editForm && (
            <form onSubmit={handleEditSave} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nome completo</Label>
                <Input
                  id="edit-name"
                  value={editForm.fullName}
                  onChange={(e) => setEditForm((f) => f && { ...f, fullName: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => f && { ...f, email: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Empresa</Label>
                <Select
                  value={editForm.companyId}
                  onValueChange={(value) => setEditForm((f) => f && { ...f, companyId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione uma empresa" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_COMPANY}>Nenhuma (usuario interno)</SelectItem>
                    {companies.map((company) => (
                      <SelectItem key={company.id} value={company.id}>
                        {company.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={saving}>
                  {saving ? "Salvando..." : "Salvar"}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Senha temporaria gerada */}
      <Dialog open={!!revealedPassword} onOpenChange={(open) => !open && setRevealedPassword(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Senha temporaria gerada</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Copie e envie esta senha ao usuario por um canal seguro. Ela nao podera ser visualizada novamente.
          </p>
          <div className="rounded-md border border-border bg-muted px-4 py-3 text-center font-mono text-lg tracking-wide">
            {revealedPassword}
          </div>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                if (revealedPassword) navigator.clipboard?.writeText(revealedPassword);
              }}
            >
              Copiar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
