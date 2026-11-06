import { NavLink, Outlet, Link } from "react-router-dom";
import { ArrowLeft, Building2, LayoutGrid, Plug, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { to: "/admin/users", label: "Usuarios", icon: Users },
  { to: "/admin/companies", label: "Empresas", icon: Building2 },
  { to: "/admin/panels", label: "Paineis", icon: LayoutGrid },
  { to: "/admin/integrations", label: "Integracoes", icon: Plug },
];

export function AdminLayout() {
  return (
    <div className="flex min-h-screen bg-background">
      <aside className="flex w-64 flex-col border-r border-border">
        <div className="flex h-16 items-center gap-2 border-b border-border px-6 font-semibold tracking-tight">
          <img src="/brand/icon.png" alt="" className="h-9 w-9 object-contain" />
          FOCO Analytics
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive ? "bg-brand-600 text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border p-3">
          <Link
            to="/"
            className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao painel
          </Link>
        </div>
      </aside>

      <div className="flex-1">
        <header className="flex h-16 items-center border-b border-border px-6">
          <h1 className="text-lg font-semibold">Administracao</h1>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
