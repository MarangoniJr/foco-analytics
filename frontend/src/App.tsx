import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ToastProvider } from "@/components/ui/toast";
import { AuthProvider } from "@/lib/auth-context";
import { ProtectedRoute } from "@/routes/ProtectedRoute";
import { LoginPage } from "@/routes/LoginPage";
import { DashboardPage } from "@/routes/DashboardPage";
import { PanelFullPage } from "@/routes/PanelFullPage";
import { AdminLayout } from "@/routes/admin/AdminLayout";
import { UsersPage } from "@/routes/admin/UsersPage";
import { RolesPage } from "@/routes/admin/RolesPage";
import { CompaniesPage } from "@/routes/admin/CompaniesPage";
import { PanelsPage } from "@/routes/admin/PanelsPage";
import { IntegrationsPage } from "@/routes/admin/IntegrationsPage";

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/panels/:panelId"
              element={
                <ProtectedRoute>
                  <PanelFullPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireSuperadmin>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="users" replace />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="roles" element={<RolesPage />} />
              <Route path="companies" element={<CompaniesPage />} />
              <Route path="panels" element={<PanelsPage />} />
              <Route path="integrations" element={<IntegrationsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
