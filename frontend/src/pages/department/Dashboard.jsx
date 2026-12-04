import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getDepartmentDashboard } from '../../services/dashboardService';
import { getAllIssues } from '../../services/issueService';
import { getIssueDetailsRoute } from '../../utils/constants';
import { formatRelativeTime, getSLAStatus, getIssueReporterName, getIssueAssigneeName } from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import PageLoader from '../../components/animations/PageLoader';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const DepartmentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const issueParams = { page: 0, size: 5, sortBy: 'createdAt', sortDir: 'DESC' };
      if (user?.departmentId) {
        issueParams.departmentId = user.departmentId;
      }
      const [statsRes, issuesRes] = await Promise.all([
        getDepartmentDashboard(),
        getAllIssues(issueParams)
      ]);
      setStats(statsRes.data);
      setRecentIssues(issuesRes.data?.content || []);
    } catch (error) {
      console.error('Error loading department dashboard:', error);
      toast.error('Failed to load department dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Department Dashboard</h1>
          <p className="text-gray-600 mt-1">
            {user?.department ? `${user.department} — Overview & Workload` : 'Department Overview & Workload'}
          </p>
        </div>
        <Link to="/department/issues" className="btn btn-primary">
          Manage Department Issues
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-lg">
          <p className="text-blue-100 text-sm">Total Issues</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalIssues ?? 0} /></p>
        </AnimatedCard>
        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white hover:shadow-lg">
          <p className="text-purple-100 text-sm">Open / Pending</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.openIssues ?? 0} /></p>
        </AnimatedCard>
        <AnimatedCard index={2} hover className="card bg-gradient-to-br from-amber-500 to-amber-600 text-white hover:shadow-lg">
          <p className="text-amber-100 text-sm">In Progress</p>
          <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.inProgressIssues ?? 0} /></p>
        </AnimatedCard>
        <AnimatedCard index={3} hover className="card bg-gradient-to-br from-emerald-500 to-emerald-600 text-white hover:shadow-lg">
          <p className="text-emerald-100 text-sm">SLA Compliance</p>
          <p className="text-3xl font-bold mt-2">
            <AnimatedCounter value={`${(stats?.slaCompliancePercentage ?? 100).toFixed(0)}%`} />
          </p>
        </AnimatedCard>
        <AnimatedCard index={4} hover className="card bg-gradient-to-br from-rose-500 to-rose-600 text-white hover:shadow-lg">
          <p className="text-rose-100 text-sm">Escalated / Breached</p>
          <p className="text-3xl font-bold mt-2">
            <AnimatedCounter value={stats?.escalatedIssues ?? 0} /> / <AnimatedCounter value={stats?.slaBreachedIssues ?? 0} />
          </p>
        </AnimatedCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Issues by Priority</h3>
          {(stats?.issuesByPriority || []).length === 0 ? (
            <p className="text-gray-500 text-center py-8">No priority data</p>
          ) : (
            <div className="space-y-3">
              {stats.issuesByPriority.map((item) => (
                <div key={item.priority} className="flex items-center justify-between">
                  <PriorityBadge priority={item.priority} />
                  <span className="font-semibold text-gray-900">
                    {item.count} ({(item.percentage ?? 0).toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Technician Workload</h3>
          {(stats?.technicianPerformance || []).length === 0 ? (
            <p className="text-gray-500 text-center py-8">No technicians found</p>
          ) : (
            <div className="space-y-3">
              {stats.technicianPerformance.map((tech) => (
                <div key={tech.technicianId} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{tech.technicianName}</p>
                    <p className="text-xs text-gray-500">
                      Assigned: {tech.assignedIssues} • In Progress: {tech.inProgressIssues} • Resolved: {tech.resolvedIssues}
                    </p>
                  </div>
                  <span className="badge badge-info">
                    SLA {(tech.slaCompliancePercentage ?? 100).toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Recent Department Issues</h3>
          <Link to="/department/issues" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            View All →
          </Link>
        </div>

        {recentIssues.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No issues found in this department</p>
        ) : (
          <div className="space-y-3">
            {recentIssues.map((issue) => {
              const sla = getSLAStatus(issue.slaDeadline);
              const assignee = getIssueAssigneeName(issue);
              return (
                <Link
                  key={issue.id}
                  to={getIssueDetailsRoute(user?.role, issue.id)}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs font-mono text-gray-500">{issue.issueId}</span>
                        <PriorityBadge priority={issue.priority} />
                        <StatusBadge status={issue.status} />
                        {issue.escalated && <span className="badge badge-danger">Escalated</span>}
                      </div>
                      <p className="font-medium text-gray-900">{issue.title}</p>
                      <p className="text-xs text-gray-600 mt-1">
                        Reporter: {getIssueReporterName(issue)}
                        {assignee ? ` • Assigned: ${assignee}` : ' • Unassigned'} • {formatRelativeTime(issue.createdAt)}
                      </p>
                    </div>
                    {issue.slaDeadline && (
                      <span className={`text-xs font-medium ${sla.isBreached ? 'text-red-600' : 'text-green-600'}`}>
                        {sla.text}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentDashboard;
