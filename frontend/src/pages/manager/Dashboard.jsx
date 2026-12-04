import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getManagerDashboard } from '../../services/dashboardService';
import { getAllIssues } from '../../services/issueService';
import { STATUS, PRIORITY, getIssueDetailsRoute, getIssuesListRoute } from '../../utils/constants';
import { formatRelativeTime, getSLAStatus, getIssueReporterName, getIssueAssigneeName } from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import PageLoader from '../../components/animations/PageLoader';
import toast from 'react-hot-toast';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const ManagerDashboard = () => {
  const { user } = useAuth();
  const issuesListRoute = getIssuesListRoute(user?.role);
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch manager dashboard stats
      const statsResponse = await getManagerDashboard();
      setStats(statsResponse.data);

      // Fetch recent issues
      const issuesResponse = await getAllIssues({
        page: 0,
        size: 5,
        sortBy: 'createdAt',
        sortDir: 'DESC'
      });
      setRecentIssues(issuesResponse.data.content || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  // Colors for charts
  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];
  const STATUS_COLORS = {
    REPORTED: '#6B7280',
    UNDER_REVIEW: '#3B82F6',
    ASSIGNED: '#8B5CF6',
    IN_PROGRESS: '#F59E0B',
    RESOLVED: '#10B981',
    CLOSED: '#6B7280',
    REOPENED: '#F97316',
    CANCELLED: '#EF4444',
    ON_HOLD: '#64748B'
  };

  const PRIORITY_COLORS = {
    LOW: '#10B981',
    MEDIUM: '#F59E0B',
    HIGH: '#F97316',
    CRITICAL: '#EF4444'
  };

  // Prepare chart data
  const categoryChartData = stats?.issuesByCategory?.map(item => ({
    name: item.categoryName,
    value: item.count,
    percentage: item.percentage.toFixed(1)
  })) || [];

  const statusChartData = stats?.issuesByStatus?.map(item => ({
    name: item.status.replace('_', ' '),
    count: item.count,
    percentage: item.percentage.toFixed(1)
  })) || [];

  const priorityChartData = stats?.issuesByPriority?.map(item => ({
    name: item.priority,
    count: item.count,
    percentage: item.percentage.toFixed(1)
  })) || [];

  const trendChartData = stats?.issuesTrend?.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Created: item.created,
    Resolved: item.resolved,
    Closed: item.closed
  })) || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manager Dashboard</h1>
          <p className="text-gray-600 mt-1">System-wide analytics and insights</p>
        </div>
        <Link to={issuesListRoute} className="btn btn-primary">
          View All Issues
        </Link>
      </div>

      {/* Main Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Issues</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalIssues || 0} /></p>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Pending Assignment</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.pendingAssignment || 0} /></p>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={2} hover className="card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-medium">In Progress</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.inProgressIssues || 0} /></p>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={3} hover className="card bg-gradient-to-br from-green-500 to-green-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Resolved</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.resolvedIssues || 0} /></p>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>
      </div>

      {/* Secondary Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnimatedCard index={0} hover className="card border-l-4 border-red-500 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">SLA Breached</p>
              <p className="text-2xl font-bold text-red-600 mt-1"><AnimatedCounter value={stats?.slaBreachedIssues || 0} /></p>
            </div>
            <div className="text-red-600">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={1} hover className="card border-l-4 border-orange-500 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Critical Priority</p>
              <p className="text-2xl font-bold text-orange-600 mt-1"><AnimatedCounter value={stats?.criticalPriorityIssues || 0} /></p>
            </div>
            <div className="text-orange-600">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={2} hover className="card border-l-4 border-blue-500 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Avg Resolution Time</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                <AnimatedCounter
                  value={stats?.averageResolutionTimeHours ? `${stats.averageResolutionTimeHours.toFixed(1)}h` : 'N/A'}
                />
              </p>
            </div>
            <div className="text-blue-600">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={3} hover className="card border-l-4 border-green-500 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">SLA Compliance</p>
              <p className="text-2xl font-bold text-green-600 mt-1">
                <AnimatedCounter
                  value={stats?.slaCompliancePercentage ? `${stats.slaCompliancePercentage.toFixed(1)}%` : 'N/A'}
                />
              </p>
            </div>
            <div className="text-green-600">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Issues by Status Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Issues by Status</h3>
          {statusChartData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={80} fontSize={12} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#3B82F6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Issues by Priority Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Issues by Priority</h3>
          {priorityChartData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={priorityChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }) => `${name}: ${percentage}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {priorityChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name] || COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Issues Trend Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">7-Day Trend</h3>
          {trendChartData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={trendChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" fontSize={12} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="Created" stroke="#3B82F6" strokeWidth={2} />
                <Line type="monotone" dataKey="Resolved" stroke="#10B981" strokeWidth={2} />
                <Line type="monotone" dataKey="Closed" stroke="#6B7280" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Issues by Category Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Issues by Category</h3>
          {categoryChartData.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No data available</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={categoryChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} fontSize={11} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="value" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Technician Performance Table */}
      {stats?.technicianPerformance && stats.technicianPerformance.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Technician Performance</h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Technician</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">In Progress</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resolved</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Avg Time (hrs)</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SLA Compliance</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats.technicianPerformance.map((tech) => (
                  <tr key={tech.technicianId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{tech.technicianName}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{tech.assignedIssues}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-yellow-600 font-medium">{tech.inProgressIssues}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-green-600 font-medium">{tech.resolvedIssues}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {tech.averageResolutionTimeHours ? tech.averageResolutionTimeHours.toFixed(1) : 'N/A'}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className={`text-sm font-medium ${
                        tech.slaCompliancePercentage >= 90 ? 'text-green-600' :
                        tech.slaCompliancePercentage >= 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {tech.slaCompliancePercentage ? `${tech.slaCompliancePercentage.toFixed(1)}%` : 'N/A'}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Issues */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Recent Issues</h3>
          <Link to={issuesListRoute} className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            View All →
          </Link>
        </div>
        
        {recentIssues.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No recent issues</p>
        ) : (
          <div className="space-y-3">
            {recentIssues.map(issue => {
              const slaStatus = getSLAStatus(issue.slaDeadline);
              const assigneeName = getIssueAssigneeName(issue);
              return (
                <Link
                  key={issue.id}
                  to={getIssueDetailsRoute(user?.role, issue.id)}
                  className="block p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray-500 font-mono">{issue.issueId}</span>
                        <PriorityBadge priority={issue.priority} />
                        <StatusBadge status={issue.status} />
                      </div>
                      <h4 className="font-medium text-gray-900">{issue.title}</h4>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        <span>Reporter: {getIssueReporterName(issue)}</span>
                        {assigneeName && <span>Assigned: {assigneeName}</span>}
                        <span>{formatRelativeTime(issue.createdAt)}</span>
                      </div>
                    </div>
                    {issue.slaDeadline && (
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded ${
                          slaStatus.isBreached ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
                        }`}
                      >
                        {slaStatus.text}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link to={issuesListRoute} className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Manage Issues</h4>
              <p className="text-sm text-gray-600">View and assign issues</p>
            </div>
          </div>
        </Link>

        <Link to="/manager/categories" className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="flex items-center gap-4">
            <div className="bg-purple-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Manage Categories</h4>
              <p className="text-sm text-gray-600">Configure issue types</p>
            </div>
          </div>
        </Link>

        <Link to="/manager/users" className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-green-50 to-green-100">
          <div className="flex items-center gap-4">
            <div className="bg-green-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Manage Users</h4>
              <p className="text-sm text-gray-600">View all users</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
};

export default ManagerDashboard;
