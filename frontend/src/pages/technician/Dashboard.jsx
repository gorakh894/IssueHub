import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getTechnicianDashboard } from '../../services/dashboardService';
import { getAllIssues } from '../../services/issueService';
import { STATUS, PRIORITY, getIssueDetailsRoute } from '../../utils/constants';
import { formatRelativeTime, getSLAStatus, getIssueCategoryName, getIssueReporterName } from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import PageLoader from '../../components/animations/PageLoader';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';

const TechnicianDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      // Fetch technician dashboard stats
      const statsResponse = await getTechnicianDashboard();
      setStats(statsResponse.data);

      // Fetch recent assigned issues
      const issuesResponse = await getAllIssues({
        assignedTo: user.id,
        page: 0,
        size: 5,
        sortBy: 'priority',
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

  const priorityCounts = stats?.issuesByPriority || [];

  // Prepare chart data
  const priorityChartData = priorityCounts.map(item => ({
    name: item.priority,
    value: item.count,
    percentage: item.percentage.toFixed(1)
  }));

  const PRIORITY_COLORS = {
    LOW: '#10B981',
    MEDIUM: '#F59E0B',
    HIGH: '#F97316',
    CRITICAL: '#EF4444'
  };

  // Status distribution data
  const statusDistribution = [
    { name: 'Pending', count: stats?.openIssues || 0, color: '#8B5CF6' },
    { name: 'In Progress', count: stats?.inProgressIssues || 0, color: '#F59E0B' },
    { name: 'Resolved', count: stats?.resolvedIssues || 0, color: '#10B981' },
    { name: 'Closed', count: stats?.closedIssues || 0, color: '#6B7280' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Technician Dashboard</h1>
          <p className="text-gray-600 mt-1">Welcome back, {user?.name}!</p>
        </div>
        <Link to="/technician/issues" className="btn btn-primary">
          View All Issues
        </Link>
      </div>

      {/* Main Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Assigned</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.totalIssues || 0} /></p>
            </div>
            <div className="bg-white bg-opacity-20 p-3 rounded-lg">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white hover:shadow-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Pending/New</p>
              <p className="text-3xl font-bold mt-2"><AnimatedCounter value={stats?.openIssues || 0} /></p>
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

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <AnimatedCard index={0} hover className="card border-l-4 border-blue-500 hover:shadow-md">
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

        <AnimatedCard index={1} hover className="card border-l-4 border-green-500 hover:shadow-md">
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

        <AnimatedCard index={2} hover className="card border-l-4 border-purple-500 hover:shadow-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Completion Rate</p>
              <p className="text-2xl font-bold text-purple-600 mt-1">
                <AnimatedCounter
                  value={stats?.totalIssues > 0
                    ? `${((stats.closedIssues / stats.totalIssues) * 100).toFixed(1)}%`
                    : 'N/A'}
                />
              </p>
            </div>
            <div className="text-purple-600">
              <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
              </svg>
            </div>
          </div>
        </AnimatedCard>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Issue Status Distribution</h3>
          {statusDistribution.every(s => s.count === 0) ? (
            <p className="text-gray-500 text-center py-8">No issues assigned yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {statusDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Priority Distribution */}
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
                  dataKey="value"
                >
                  {priorityChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PRIORITY_COLORS[entry.name] || '#3B82F6'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Assigned Issues */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Recent Assigned Issues</h3>
          <Link to="/technician/issues" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
            View All →
          </Link>
        </div>
        
        {recentIssues.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="mx-auto h-16 w-16 text-gray-400 mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
              />
            </svg>
            <h4 className="text-lg font-medium text-gray-900 mb-2">No issues assigned</h4>
            <p className="text-gray-500">You have no issues assigned to you at the moment</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentIssues.map(issue => {
              const slaStatus = getSLAStatus(issue.slaDeadline);
              const categoryName = getIssueCategoryName(issue);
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
                      <h4 className="font-medium text-gray-900 mb-1">{issue.title}</h4>
                      <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                        {categoryName && (
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                            </svg>
                            {categoryName}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          {getIssueReporterName(issue)}
                        </span>
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          {formatRelativeTime(issue.createdAt)}
                        </span>
                      </div>
                    </div>
                    {issue.slaDeadline && (
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded whitespace-nowrap ${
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
        <Link to="/technician/issues" className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">My Assigned Issues</h4>
              <p className="text-sm text-gray-600">View and update issues</p>
            </div>
          </div>
        </Link>

        <Link to="/technician/issues?status=IN_PROGRESS" className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-yellow-50 to-yellow-100">
          <div className="flex items-center gap-4">
            <div className="bg-yellow-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">In Progress</h4>
              <p className="text-sm text-gray-600">{stats?.inProgressIssues || 0} active issues</p>
            </div>
          </div>
        </Link>

        <Link to="/technician/issues?status=ASSIGNED" className="card hover:shadow-lg transition-shadow bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="flex items-center gap-4">
            <div className="bg-purple-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h4 className="font-semibold text-gray-900">Pending Action</h4>
              <p className="text-sm text-gray-600">{stats?.openIssues || 0} waiting to start</p>
            </div>
          </div>
        </Link>
      </div>

      {/* Performance Insight */}
      {stats && stats.totalIssues > 0 && (
        <div className="card bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-200">
          <div className="flex items-start gap-4">
            <div className="bg-indigo-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 mb-2">Performance Insights</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Total Issues Handled:</span>
                  <span className="font-medium text-gray-900">{stats.totalIssues}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Resolution Rate:</span>
                  <span className="font-medium text-green-600">
                    {stats.totalIssues > 0 
                      ? `${((stats.resolvedIssues / stats.totalIssues) * 100).toFixed(1)}%`
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Response Time:</span>
                  <span className="font-medium text-blue-600">
                    {stats.averageResolutionTimeHours 
                      ? `${stats.averageResolutionTimeHours.toFixed(1)} hours`
                      : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">SLA Performance:</span>
                  <span className={`font-medium ${
                    stats.slaCompliancePercentage >= 90 ? 'text-green-600' :
                    stats.slaCompliancePercentage >= 70 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {stats.slaCompliancePercentage 
                      ? `${stats.slaCompliancePercentage.toFixed(1)}%`
                      : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TechnicianDashboard;
