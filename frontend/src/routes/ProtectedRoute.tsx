import { Navigate } from "react-router-dom";

import { useAuth } from "@/lib/auth-context";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requirePermission?: string;
  requireSuperadmin?: boolean;
}

export function ProtectedRoute({ children, requirePermission, requireSuperadmin }: ProtectedRouteProps) {
  const { user, loading, hasPermission } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if ((requirePermission && !hasPermission(requirePermission)) || (requireSuperadmin && !user.is_superadmin)) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-background text-center">
        <h1 className="text-2xl font-semibold">Acesso restrito</h1>
        <p className="text-muted-foreground">Voce nao tem permissao para acessar esta area.</p>
      </div>
    );
  }

  return <>{children}</>;
}
