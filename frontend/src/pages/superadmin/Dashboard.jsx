import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getSuperAdminDashboard } from '../../services/dashboardService';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import PageLoader from '../../components/animations/PageLoader';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';

const SuperAdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await getSuperAdminDashboard(7);
      setStats(res.data);
    } catch (error) {
      console.error('Error fetching super admin stats:', error);
      toast.error('Failed to load system analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  const roleChartData = Object.entries(stats?.usersByRole || {}).map(([role, count]) => ({
    role: role.replace('_', ' '),
    count
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Super Admin Console</h1>
          <p className="text-gray-600 mt-1">System-wide governance, campus configuration, and role analytics</p>
        </div>
        <div className="flex gap-2">
          <Link to="/super-admin/users" className="btn btn-primary">Manage Users & Roles</Link>
          <Link to="/super-admin/departments" className="btn btn-secondary">Departments</Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-indigo-500 to-indigo-600 text-white hover:shadow-lg">
          <p className="text-indigo-100 text-sm">Total Users</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalUsers ?? 0} /></p>
          <p className="text-xs text-indigo-100 mt-1"><AnimatedCounter value={stats?.activeUsers ?? 0} /> active</p>
        </AnimatedCard>
        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-lg">
          <p className="text-blue-100 text-sm">Departments</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalDepartments ?? 0} /></p>
        </AnimatedCard>
        <AnimatedCard index={2} hover className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white hover:shadow-lg">
          <p className="text-purple-100 text-sm">Buildings</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalBuildings ?? 0} /></p>
        </AnimatedCard>
        <AnimatedCard index={3} hover className="card bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-lg">
          <p className="text-emerald-100 text-sm">Total Issues / SLA</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalIssues ?? 0} /></p>
          <p className="text-xs text-emerald-100 mt-1">
            <AnimatedCounter value={`${(stats?.slaCompliancePercentage ?? 100).toFixed(1)}%`} /> compliant
          </p>
        </AnimatedCard>
        <AnimatedCard index={4} hover className="card bg-gradient-to-br from-rose-500 to-rose-600 text-white hover:shadow-lg">
          <p className="text-rose-100 text-sm">Escalated Issues</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.escalatedIssues ?? 0} /></p>
        </AnimatedCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AnimatedCard index={2} className="card">
          <h3 className="text-lg font-semibold mb-4">Users by Role</h3>
          {roleChartData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No user data</p>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={roleChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="role" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </AnimatedCard>

        <AnimatedCard index={3} className="card space-y-3">
          <h3 className="text-lg font-semibold mb-2">Platform Quick Links</h3>
          <Link to="/super-admin/users" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
            <p className="font-medium text-gray-900">Users, Admins & Role Assignments</p>
            <p className="text-xs text-gray-500">Provision Admins, Department Heads, Technicians, Faculty & Students</p>
          </Link>
          <Link to="/super-admin/departments" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
            <p className="font-medium text-gray-900">Campus Departments</p>
            <p className="text-xs text-gray-500">Configure departments and assign Department Heads</p>
          </Link>
          <Link to="/super-admin/buildings" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
            <p className="font-medium text-gray-900">Campus Buildings</p>
            <p className="text-xs text-gray-500">Configure campus buildings, floors, and location presets</p>
          </Link>
          <Link to="/super-admin/reports" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
            <p className="font-medium text-gray-900">System Analytics & Exports</p>
            <p className="text-xs text-gray-500">Export CSV/PDF reports across all campus issues</p>
          </Link>
          <Link to="/super-admin/audit-logs" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100">
            <p className="font-medium text-gray-900">Audit Logs & Security Trail</p>
            <p className="text-xs text-gray-500">Review authentication, role changes, and issue workflow events</p>
          </Link>
          <Link to="/super-admin/settings" className="block p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <p className="font-medium text-gray-900">System Settings & SLA Policies</p>
            <p className="text-xs text-gray-500">Configure SLA deadlines, auto-escalation, and registration controls</p>
          </Link>
        </AnimatedCard>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
