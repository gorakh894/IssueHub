import { useState, useEffect } from 'react';
import { getManagerDashboard } from '../../services/dashboardService';
import { getAllIssues } from '../../services/issueService';
import { getAllCategories } from '../../services/categoryService';
import { getTechnicians } from '../../services/userService';
import { STATUS, PRIORITY } from '../../utils/constants';
import { AnimatePresence, motion } from 'motion/react';
import LoadingSpinner from '../../components/LoadingSpinner';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import PageLoader from '../../components/animations/PageLoader';
import { DURATION, EASE } from '../../components/animations/animationVariants';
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

const Reports = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('7'); // days
  const [reportType, setReportType] = useState('overview'); // overview, performance, sla, workload

  useEffect(() => {
    fetchReportData();
  }, [dateRange]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const response = await getManagerDashboard(Number(dateRange));
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching report data:', error);
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <PageLoader />;
  }

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  // Prepare chart data
  const categoryData = stats?.issuesByCategory?.map(item => ({
    name: item.categoryName,
    issues: item.count
  })) || [];

  const statusData = stats?.issuesByStatus?.map(item => ({
    name: item.status.replace('_', ' '),
    count: item.count
  })) || [];

  const priorityData = stats?.issuesByPriority?.map(item => ({
    name: item.priority,
    count: item.count,
    percentage: item.percentage
  })) || [];

  const trendData = stats?.issuesTrend?.map(item => ({
    date: new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    Created: item.created,
    Resolved: item.resolved
  })) || [];

  const techPerformanceData = stats?.technicianPerformance?.map(tech => ({
    name: tech.technicianName.split(' ')[0], // First name only
    assigned: tech.assignedIssues,
    resolved: tech.resolvedIssues,
    sla: tech.slaCompliancePercentage
  })) || [];

  const escapeCsv = (value) => {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const handleExport = (format) => {
    if (format === 'pdf') {
      window.print();
      return;
    }

    if (format === 'csv') {
      const rows = [
        ['Section', 'Label', 'Metric 1', 'Metric 2', 'Metric 3'],
        ['Summary', 'Total Issues', stats?.totalIssues ?? 0, '', ''],
        ['Summary', 'Open Issues', stats?.openIssues ?? 0, '', ''],
        ['Summary', 'In Progress', stats?.inProgressIssues ?? 0, '', ''],
        ['Summary', 'Resolved Issues', stats?.resolvedIssues ?? 0, '', ''],
        ['Summary', 'Closed Issues', stats?.closedIssues ?? 0, '', ''],
        ['Summary', 'Avg Resolution Hours', stats?.averageResolutionTimeHours ?? 0, '', ''],
        ['Summary', 'SLA Compliance (%)', stats?.slaCompliancePercentage ?? 100, '', ''],
        ...(stats?.issuesByCategory || []).map(c => ['Category', c.categoryName, c.count, `${(c.percentage ?? 0).toFixed(1)}%`, '']),
        ...(stats?.issuesByStatus || []).map(s => ['Status', s.status, s.count, `${(s.percentage ?? 0).toFixed(1)}%`, '']),
        ...(stats?.issuesByPriority || []).map(p => ['Priority', p.priority, p.count, `${(p.percentage ?? 0).toFixed(1)}%`, '']),
        ...(stats?.issuesTrend || []).map(t => ['Trend', t.date, `Created: ${t.created}`, `Resolved: ${t.resolved}`, `Closed: ${t.closed}`]),
        ...(stats?.technicianPerformance || []).map(t => [
          'Technician',
          t.technicianName,
          `Assigned: ${t.assignedIssues}`,
          `Resolved: ${t.resolvedIssues}`,
          `SLA: ${(t.slaCompliancePercentage ?? 0).toFixed(1)}%`
        ])
      ];

      const csvContent = rows.map(row => row.map(escapeCsv).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `issuehub-report-${dateRange}d-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success('CSV report downloaded');
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-gray-600 mt-1">Comprehensive insights and data analysis</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('pdf')} className="btn btn-secondary">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export PDF
          </button>
          <button onClick={() => handleExport('csv')} className="btn btn-secondary">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export CSV
          </button>
          <button onClick={handlePrint} className="btn btn-primary">
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            Print
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card print:hidden">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[200px]">
            <label className="label">Report Type</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="input"
            >
              <option value="overview">Overview</option>
              <option value="performance">Performance</option>
              <option value="sla">SLA Compliance</option>
              <option value="workload">Workload Distribution</option>
            </select>
          </div>
          <div className="flex-1 min-w-[200px]">
            <label className="label">Date Range</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="input"
            >
              <option value="7">Last 7 Days</option>
              <option value="14">Last 14 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
            </select>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <AnimatePresence mode="wait">
      {reportType === 'overview' && (
        <motion.div
          key="overview"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: DURATION.normal, ease: EASE }}
          className="space-y-6"
        >
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-50 to-blue-100 print:border print:border-blue-200 hover:shadow-md">
              <div className="text-3xl font-bold text-blue-900"><AnimatedCounter value={stats?.totalIssues || 0} /></div>
              <div className="text-sm text-blue-700">Total Issues</div>
            </AnimatedCard>
            <AnimatedCard index={1} hover className="card bg-gradient-to-br from-green-50 to-green-100 print:border print:border-green-200 hover:shadow-md">
              <div className="text-3xl font-bold text-green-900"><AnimatedCounter value={stats?.resolvedIssues || 0} /></div>
              <div className="text-sm text-green-700">Resolved</div>
            </AnimatedCard>
            <AnimatedCard index={2} hover className="card bg-gradient-to-br from-yellow-50 to-yellow-100 print:border print:border-yellow-200 hover:shadow-md">
              <div className="text-3xl font-bold text-yellow-900"><AnimatedCounter value={stats?.inProgressIssues || 0} /></div>
              <div className="text-sm text-yellow-700">In Progress</div>
            </AnimatedCard>
            <AnimatedCard index={3} hover className="card bg-gradient-to-br from-red-50 to-red-100 print:border print:border-red-200 hover:shadow-md">
              <div className="text-3xl font-bold text-red-900"><AnimatedCounter value={stats?.slaBreachedIssues || 0} /></div>
              <div className="text-sm text-red-700">SLA Breached</div>
            </AnimatedCard>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Issues by Status</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={statusData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} fontSize={12} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Issues by Priority</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={priorityData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percentage }) => `${name}: ${percentage.toFixed(1)}%`}
                    outerRadius={100}
                    dataKey="count"
                  >
                    {priorityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="card lg:col-span-2">
              <h3 className="text-lg font-semibold mb-4">Trend Analysis - Last {dateRange} Days</h3>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="Created" stroke="#3B82F6" strokeWidth={2} />
                  <Line type="monotone" dataKey="Resolved" stroke="#10B981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card lg:col-span-2">
              <h3 className="text-lg font-semibold mb-4">Issues by Category</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={categoryData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} fontSize={11} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="issues" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>
      )}
      </AnimatePresence>

      {reportType === 'performance' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
              <div className="text-3xl font-bold text-blue-900">
                {stats?.averageResolutionTimeHours ? `${stats.averageResolutionTimeHours.toFixed(1)}h` : 'N/A'}
              </div>
              <div className="text-sm text-blue-700">Avg Resolution Time</div>
            </div>
            <div className="card bg-gradient-to-br from-green-50 to-green-100">
              <div className="text-3xl font-bold text-green-900">
                {stats?.slaCompliancePercentage ? `${stats.slaCompliancePercentage.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="text-sm text-green-700">SLA Compliance</div>
            </div>
            <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
              <div className="text-3xl font-bold text-purple-900">
                {stats?.totalIssues > 0 ? `${((stats.resolvedIssues / stats.totalIssues) * 100).toFixed(1)}%` : '0%'}
              </div>
              <div className="text-sm text-purple-700">Resolution Rate</div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Technician Performance Comparison</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={techPerformanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="assigned" fill="#3B82F6" name="Assigned" />
                <Bar dataKey="resolved" fill="#10B981" name="Resolved" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card overflow-x-auto">
            <h3 className="text-lg font-semibold mb-4">Detailed Performance Metrics</h3>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Technician</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Assigned</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resolved</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Avg Time (hrs)</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SLA Compliance</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {stats?.technicianPerformance?.map((tech) => (
                  <tr key={tech.technicianId}>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{tech.technicianName}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">{tech.assignedIssues}</td>
                    <td className="px-4 py-3 text-sm text-green-600 font-medium">{tech.resolvedIssues}</td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {tech.averageResolutionTimeHours ? tech.averageResolutionTimeHours.toFixed(1) : 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span className={`font-medium ${
                        tech.slaCompliancePercentage >= 90 ? 'text-green-600' :
                        tech.slaCompliancePercentage >= 70 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {tech.slaCompliancePercentage ? `${tech.slaCompliancePercentage.toFixed(1)}%` : 'N/A'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {reportType === 'sla' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="card bg-gradient-to-br from-green-50 to-green-100">
              <div className="text-3xl font-bold text-green-900">
                {stats?.totalIssues - stats?.slaBreachedIssues || 0}
              </div>
              <div className="text-sm text-green-700">Within SLA</div>
            </div>
            <div className="card bg-gradient-to-br from-red-50 to-red-100">
              <div className="text-3xl font-bold text-red-900">{stats?.slaBreachedIssues || 0}</div>
              <div className="text-sm text-red-700">SLA Breached</div>
            </div>
            <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
              <div className="text-3xl font-bold text-blue-900">
                {stats?.slaCompliancePercentage ? `${stats.slaCompliancePercentage.toFixed(1)}%` : 'N/A'}
              </div>
              <div className="text-sm text-blue-700">Compliance Rate</div>
            </div>
            <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
              <div className="text-3xl font-bold text-purple-900">
                {stats?.averageResolutionTimeHours ? `${stats.averageResolutionTimeHours.toFixed(1)}h` : 'N/A'}
              </div>
              <div className="text-sm text-purple-700">Avg Resolution</div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">SLA Compliance by Priority</h3>
            <div className="space-y-4">
              {priorityData.map((item, index) => (
                <div key={index}>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">{item.name}</span>
                    <span className="text-sm text-gray-600">{item.count} issues</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${
                        index === 0 ? 'bg-green-500' :
                        index === 1 ? 'bg-yellow-500' :
                        index === 2 ? 'bg-orange-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${item.percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">SLA Performance Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <div className="bg-green-600 text-white p-3 rounded-lg">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-green-900">Strong Performance</h4>
                    <p className="text-sm text-green-700">
                      {stats?.slaCompliancePercentage >= 90 ? 'Excellent SLA compliance!' : 'Meeting most SLA targets'}
                    </p>
                  </div>
                </div>
              </div>

              <div className={`border rounded-lg p-4 ${
                stats?.slaBreachedIssues > 5 ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'
              }`}>
                <div className="flex items-center gap-3">
                  <div className={`text-white p-3 rounded-lg ${
                    stats?.slaBreachedIssues > 5 ? 'bg-red-600' : 'bg-yellow-600'
                  }`}>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className={`font-semibold ${
                      stats?.slaBreachedIssues > 5 ? 'text-red-900' : 'text-yellow-900'
                    }`}>
                      {stats?.slaBreachedIssues > 5 ? 'Attention Needed' : 'Room for Improvement'}
                    </h4>
                    <p className={`text-sm ${
                      stats?.slaBreachedIssues > 5 ? 'text-red-700' : 'text-yellow-700'
                    }`}>
                      {stats?.slaBreachedIssues} issues have breached SLA
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {reportType === 'workload' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
              <div className="text-3xl font-bold text-blue-900">
                {stats?.technicianPerformance?.length || 0}
              </div>
              <div className="text-sm text-blue-700">Total Technicians</div>
            </div>
            <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
              <div className="text-3xl font-bold text-purple-900">
                {stats?.technicianPerformance?.length > 0
                  ? (stats.technicianPerformance.reduce((sum, t) => sum + t.assignedIssues, 0) / stats.technicianPerformance.length).toFixed(1)
                  : 0}
              </div>
              <div className="text-sm text-purple-700">Avg Workload</div>
            </div>
            <div className="card bg-gradient-to-br from-orange-50 to-orange-100">
              <div className="text-3xl font-bold text-orange-900">
                {stats?.technicianPerformance?.reduce((sum, t) => sum + t.assignedIssues, 0) || 0}
              </div>
              <div className="text-sm text-orange-700">Total Assigned</div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Workload Distribution</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={techPerformanceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="name" type="category" width={100} />
                <Tooltip />
                <Legend />
                <Bar dataKey="assigned" fill="#3B82F6" name="Assigned Issues" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Workload Balance Analysis</h3>
            <div className="space-y-4">
              {stats?.technicianPerformance?.map((tech, index) => {
                const avgWorkload = stats.technicianPerformance.reduce((sum, t) => sum + t.assignedIssues, 0) / stats.technicianPerformance.length;
                const variance = ((tech.assignedIssues - avgWorkload) / avgWorkload * 100).toFixed(0);
                return (
                  <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{tech.technicianName}</h4>
                      <p className="text-sm text-gray-600">{tech.assignedIssues} assigned issues</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-medium ${
                        Math.abs(variance) <= 20 ? 'text-green-600' :
                        Math.abs(variance) <= 40 ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {variance > 0 ? '+' : ''}{variance}% vs avg
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Print-specific footer */}
      <div className="hidden print:block text-center text-sm text-gray-500 mt-8">
        <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
        <p className="mt-1">IssueHub - Issue Tracking and Resolution Platform</p>
      </div>
    </div>
  );
};

export default Reports;
