import * as React from "react";
import { Link } from "react-router-dom";
import { FileText, LayoutGrid, LogOut, Settings, Settings2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { MyDashboard } from "@/lib/types";

const MENU_ICONS: Record<string, typeof LayoutGrid> = {
  dashboards: LayoutGrid,
  relatorios: FileText,
  configuracoes: Settings2,
};

export function DashboardPage() {
  const { user, logout } = useAuth();
  const [data, setData] = React.useState<MyDashboard | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    apiFetch<MyDashboard>("/me/dashboard")
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const menus = data?.menus ?? [];
  const panels = data?.panels ?? [];
  const showSidebar = !loading && menus.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <div className="flex items-center gap-2 font-semibold tracking-tight">
          <img src="/brand/icon.png" alt="" className="h-9 w-9 object-contain" />
          FOCO Analytics
        </div>
        <div className="flex items-center gap-3">
          {user?.is_superadmin && (
            <Button asChild variant="outline" size="sm">
              <Link to="/admin">
                <Settings className="h-4 w-4" />
                Administracao
              </Link>
            </Button>
          )}
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{user?.full_name}</span>
          </div>
          <Button variant="ghost" size="icon" onClick={() => logout()} title="Sair">
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-1">
        {showSidebar && (
          <aside className="w-60 border-r border-border p-3">
            <p className="px-2 pb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Menus
            </p>
            <nav className="space-y-1">
              {menus.map((menu, index) => {
                const Icon = MENU_ICONS[menu.key] ?? LayoutGrid;
                return (
                  <div
                    key={menu.id}
                    className={
                      "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium " +
                      (index === 0
                        ? "bg-brand-600 text-white"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground")
                    }
                    title={menu.description ?? undefined}
                  >
                    <Icon className="h-4 w-4" />
                    {menu.label}
                  </div>
                );
              })}
            </nav>
          </aside>
        )}

        <main className="flex-1 p-6">
          {!loading && panels.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {panels.map((panel) => (
                <Link
                  key={panel.id}
                  to={`/dashboard/panels/${panel.id}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="p-4 pb-3">
                    <h3 className="truncate text-center font-semibold leading-tight">{panel.name}</h3>
                  </div>
                  <div className="flex h-44 items-center justify-center border-t border-border bg-gradient-to-b from-muted/40 to-muted/10">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-border">
                      <img src="/brand/icon.png" alt="" className="h-11 w-11 object-contain" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {!loading && panels.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum painel disponivel ainda.</p>
          )}
        </main>
      </div>
    </div>
  );
}
