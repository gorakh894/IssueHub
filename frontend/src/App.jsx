import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { HelmetProvider } from 'react-helmet-async';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import PrivateRoute from './components/PrivateRoute';

// Landing Page
import LandingPage from './pages/LandingPage';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Employee Pages
import EmployeeDashboard from './pages/employee/Dashboard';
import CreateIssue from './pages/employee/CreateIssue';
import MyIssues from './pages/employee/MyIssues';
import IssueDetails from './pages/employee/IssueDetails';

// Manager Pages
import ManagerDashboard from './pages/manager/Dashboard';
import AllIssues from './pages/manager/AllIssues';
import Users from './pages/manager/Users';
import Technicians from './pages/manager/Technicians';
import Categories from './pages/manager/Categories';
import Departments from './pages/manager/Departments';
import Buildings from './pages/manager/Buildings';
import Reports from './pages/manager/Reports';

// Department Head Pages
import DepartmentDashboard from './pages/department/Dashboard';
import DepartmentIssues from './pages/department/DepartmentIssues';

// Super Admin Pages
import SuperAdminDashboard from './pages/superadmin/Dashboard';
import AuditLogs from './pages/superadmin/AuditLogs';
import SystemSettings from './pages/superadmin/SystemSettings';

// Technician Pages
import TechnicianDashboard from './pages/technician/Dashboard';
import AssignedIssues from './pages/technician/AssignedIssues';
import WorkHistory from './pages/technician/WorkHistory';

// Common Pages
import Profile from './pages/common/Profile';
import Notifications from './pages/common/Notifications';
import NotFound from './pages/NotFound';

function App() {
  return (
    <HelmetProvider>
      <MotionConfig reducedMotion="user">
        <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AuthProvider>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
              success: {
                duration: 3000,
                iconTheme: {
                  primary: '#10b981',
                  secondary: '#fff',
                },
              },
              error: {
                duration: 4000,
                iconTheme: {
                  primary: '#ef4444',
                  secondary: '#fff',
                },
              },
            }}
          />
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Student Routes */}
            <Route path="/student" element={<PrivateRoute role="STUDENT" />}>
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="create-issue" element={<CreateIssue />} />
              <Route path="my-issues" element={<MyIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
            </Route>

            {/* Faculty Routes */}
            <Route path="/faculty" element={<PrivateRoute role="FACULTY" />}>
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="create-issue" element={<CreateIssue />} />
              <Route path="my-issues" element={<MyIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
            </Route>

            {/* Employee Routes */}
            <Route path="/employee" element={<PrivateRoute role="EMPLOYEE" />}>
              <Route path="dashboard" element={<EmployeeDashboard />} />
              <Route path="create-issue" element={<CreateIssue />} />
              <Route path="my-issues" element={<MyIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
            </Route>

            {/* Department Head Routes */}
            <Route path="/department" element={<PrivateRoute role="DEPARTMENT_HEAD" />}>
              <Route path="dashboard" element={<DepartmentDashboard />} />
              <Route path="issues" element={<DepartmentIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
              <Route path="technicians" element={<Technicians />} />
              <Route path="reports" element={<Reports />} />
            </Route>

            {/* Manager Routes */}
            <Route path="/manager" element={<PrivateRoute role="MANAGER" />}>
              <Route path="dashboard" element={<ManagerDashboard />} />
              <Route path="issues" element={<AllIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
              <Route path="users" element={<Users />} />
              <Route path="technicians" element={<Technicians />} />
              <Route path="departments" element={<Departments />} />
              <Route path="buildings" element={<Buildings />} />
              <Route path="categories" element={<Categories />} />
              <Route path="reports" element={<Reports />} />
            </Route>

            {/* Technician Routes */}
            <Route path="/technician" element={<PrivateRoute role="TECHNICIAN" />}>
              <Route path="dashboard" element={<TechnicianDashboard />} />
              <Route path="issues" element={<AssignedIssues />} />
              <Route path="work-history" element={<WorkHistory />} />
              <Route path="issues/:id" element={<IssueDetails />} />
            </Route>

            {/* Admin Routes (shares Manager routes) */}
            <Route path="/admin" element={<PrivateRoute role="ADMIN" />}>
              <Route path="dashboard" element={<ManagerDashboard />} />
              <Route path="issues" element={<AllIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
              <Route path="users" element={<Users />} />
              <Route path="technicians" element={<Technicians />} />
              <Route path="departments" element={<Departments />} />
              <Route path="buildings" element={<Buildings />} />
              <Route path="categories" element={<Categories />} />
              <Route path="reports" element={<Reports />} />
              <Route path="audit-logs" element={<AuditLogs />} />
              <Route path="settings" element={<SystemSettings />} />
            </Route>

            {/* Super Admin Routes */}
            <Route path="/super-admin" element={<PrivateRoute role="SUPER_ADMIN" />}>
              <Route path="dashboard" element={<SuperAdminDashboard />} />
              <Route path="issues" element={<AllIssues />} />
              <Route path="issues/:id" element={<IssueDetails />} />
              <Route path="users" element={<Users />} />
              <Route path="technicians" element={<Technicians />} />
              <Route path="departments" element={<Departments />} />
              <Route path="buildings" element={<Buildings />} />
              <Route path="categories" element={<Categories />} />
              <Route path="reports" element={<Reports />} />
              <Route path="audit-logs" element={<AuditLogs />} />
              <Route path="settings" element={<SystemSettings />} />
            </Route>

            {/* Common Routes */}
            <Route path="/profile" element={<PrivateRoute />}>
              <Route index element={<Profile />} />
            </Route>
            <Route path="/notifications" element={<PrivateRoute />}>
              <Route index element={<Notifications />} />
            </Route>

            {/* Default Routes */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </Router>
      </MotionConfig>
    </HelmetProvider>
  );
}

export default App;
