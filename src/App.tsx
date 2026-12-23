import React from "react";

import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router";

import { App as AntdApp, Button, ConfigProvider, Result, Spin, type ThemeConfig } from "antd";

import { Layout } from "@/components";
import { AuthProvider, SocketProvider, useAuth } from "@/providers/bizpulse";
import {
  CompanyCreatePage,
  CompanyEditPage,
  CompanyListPage,
  CustomersPage,
  DashboardPage,
  EmployeesPage,
  LeadsPage,
  LoginPage,
  SalesPage,
  SimulatorPage,
  TasksCreatePage,
  TasksEditPage,
  TasksListPage,
} from "@/routes";

import "@ant-design/v5-patch-for-react-19";
import "@refinedev/antd/dist/reset.css";

const fintechTheme: ThemeConfig = {
  token: {
    colorPrimary: "#1D4ED8",
    colorInfo: "#1D4ED8",
    colorSuccess: "#059669",
    colorWarning: "#D97706",
    colorError: "#DC2626",
    colorTextBase: "#0F172A",
    colorTextSecondary: "#475467",
    colorTextTertiary: "#667085",
    colorBgLayout: "#F6F7F9",
    colorBgContainer: "#FFFFFF",
    colorBgElevated: "#FFFFFF",
    colorBorder: "#EAECF0",
    colorBorderSecondary: "#F2F4F7",
    fontFamily:
      "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
    fontSize: 14,
    borderRadius: 10,
    borderRadiusLG: 14,
    borderRadiusSM: 8,
    boxShadowTertiary: "0 1px 2px rgba(16, 24, 40, 0.04)",
  },
  components: {
    Layout: {
      bodyBg: "#F6F7F9",
      headerBg: "#FFFFFF",
      siderBg: "#FFFFFF",
      triggerBg: "#FFFFFF",
      triggerColor: "#667085",
    },
    Card: {
      borderRadiusLG: 14,
      headerBg: "transparent",
      headerFontSize: 14,
    },
    Button: {
      borderRadius: 10,
      controlHeight: 38,
      fontWeight: 500,
    },
    Input: {
      borderRadius: 10,
      controlHeight: 38,
    },
    InputNumber: {
      borderRadius: 10,
      controlHeight: 38,
    },
    Select: {
      borderRadius: 10,
      controlHeight: 38,
    },
    Tag: {
      borderRadiusSM: 9999,
    },
    Table: {
      headerBg: "#F9FAFB",
      headerColor: "#667085",
      rowHoverBg: "#F9FAFB",
      borderColor: "#EAECF0",
    },
    Modal: {
      borderRadiusLG: 16,
    },
    Drawer: {
      colorBgElevated: "#FFFFFF",
    },
  },
};

const FullScreenLoader: React.FC = () => (
  <div
    style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 14,
      background: "#F6F7F9",
    }}
  >
    <Spin size="large" />
    <span style={{ fontSize: 13, color: "#667085", fontWeight: 500 }}>
      Connecting to BizPulse…
    </span>
  </div>
);

const ProtectedRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <FullScreenLoader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
};

const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdmin, role } = useAuth();
  const navigate = useNavigate();

  if (!isAdmin) {
    return (
      <div
        className="fintech-card"
        style={{
          background: "#FFFFFF",
          border: "1px solid #EAECF0",
          borderRadius: 14,
          padding: "32px 16px",
        }}
      >
        <Result
          status="403"
          title="Access Restricted"
          subTitle={`The Live Demo Simulator is reserved for Admin accounts. You are currently signed in as ${role || "Employee"}.`}
          extra={
            <Button type="primary" onClick={() => navigate("/")}>
              Back to Dashboard
            </Button>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
};

const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  return (
    <Result
      status="404"
      title="Page not found"
      subTitle="The requested BizPulse page does not exist."
      extra={
        <Button type="primary" onClick={() => navigate("/")}>
          Back to Dashboard
        </Button>
      }
    />
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <ConfigProvider theme={fintechTheme}>
        <AntdApp>
          <AuthProvider>
            <SocketProvider>
              <Routes>
                {/* Public auth route */}
                <Route path="/login" element={<LoginPage />} />

                {/* Protected BizPulse workspace */}
                <Route element={<ProtectedRoute />}>
                  <Route index element={<DashboardPage />} />

                  <Route path="/companies">
                    <Route index element={<CompanyListPage />} />
                    <Route path="new" element={<CompanyCreatePage />} />
                    <Route path="edit/:id" element={<CompanyEditPage />} />
                  </Route>

                  <Route path="/customers" element={<CustomersPage />} />
                  <Route path="/leads" element={<LeadsPage />} />
                  <Route path="/sales" element={<SalesPage />} />

                  <Route
                    path="/tasks"
                    element={
                      <TasksListPage>
                        <Outlet />
                      </TasksListPage>
                    }
                  >
                    <Route path="new" element={<TasksCreatePage />} />
                    <Route path="edit/:id" element={<TasksEditPage />} />
                  </Route>

                  <Route path="/employees" element={<EmployeesPage />} />

                  <Route
                    path="/simulator"
                    element={
                      <AdminRoute>
                        <SimulatorPage />
                      </AdminRoute>
                    }
                  />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </SocketProvider>
          </AuthProvider>
        </AntdApp>
      </ConfigProvider>
    </BrowserRouter>
  );
};

export default App;
