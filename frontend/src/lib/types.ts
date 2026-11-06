export interface Permission {
  id: string;
  code: string;
  description: string | null;
}

export interface Role {
  id: string;
  name: string;
  description: string | null;
  permissions: Permission[];
}

/** Painel administrativo (tela de Paineis) — inclui a config do Power BI. */
export interface Panel {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  workspace_id: string | null;
  report_id: string | null;
  public_embed_url: string | null;
  companies: CompanySummary[];
}

/** Painel como aparece pro usuario final (dentro de Company.panels) — sem IDs do Power BI. */
export interface CompanyPanel {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  has_embed: boolean;
}

export interface Menu {
  id: string;
  key: string;
  label: string;
  description: string | null;
}

export interface CompanySummary {
  id: string;
  name: string;
  is_active: boolean;
}

export interface Company {
  id: string;
  name: string;
  document: string | null;
  is_active: boolean;
  panels: CompanyPanel[];
  menus: Menu[];
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  is_superadmin: boolean;
  must_change_password: boolean;
  last_login_at: string | null;
  created_at: string;
  roles: Role[];
  company: CompanySummary | null;
}

export interface PowerBiConnector {
  id: string;
  name: string;
  client_id: string;
  tenant_id: string;
  has_secret: boolean;
  is_connected: boolean;
  last_tested_at: string | null;
}

export interface EmbedConfig {
  embed_type: "public" | "service_principal";
  embed_url: string;
  access_token: string | null;
  expiration: string | null;
}

/** Painel como aparece em /me/dashboard — pro superadmin vem com company_names preenchido
 * (ve os paineis de todas as empresas); pro usuario comum vem vazio (so ve os da propria). */
export interface DashboardPanel {
  id: string;
  name: string;
  description: string | null;
  has_embed: boolean;
  company_names: string[];
}

export interface MyDashboard {
  menus: Menu[];
  panels: DashboardPanel[];
}
