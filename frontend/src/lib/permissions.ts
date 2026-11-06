export const RESOURCE_LABELS: Record<string, string> = {
  users: "Usuarios",
  roles: "Papeis",
  companies: "Empresas",
  panels: "Paineis",
};

export const ACTION_LABELS: Record<string, string> = {
  view: "Visualizar",
  create: "Criar",
  edit: "Editar",
  delete: "Excluir",
};

export const RESOURCE_ORDER = ["users", "roles", "companies", "panels"];
export const ACTION_ORDER = ["view", "create", "edit", "delete"];

export function parsePermissionCode(code: string): { resource: string; action: string } {
  const [resource, action] = code.split(".");
  return { resource, action };
}

export function permissionLabel(code: string): string {
  const { resource, action } = parsePermissionCode(code);
  const resourceLabel = RESOURCE_LABELS[resource] ?? resource;
  const actionLabel = ACTION_LABELS[action] ?? action;
  return `${actionLabel} ${resourceLabel}`;
}
