import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getTechnicians } from '../../services/userService';
import { getAllIssues } from '../../services/issueService';
import { getIssueDetailsRoute, getIssuesListRoute } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/helpers';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const Technicians = () => {
  const { user } = useAuth();
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTechnician, setSelectedTechnician] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [technicianIssues, setTechnicianIssues] = useState([]);
  const [issuesLoading, setIssuesLoading] = useState(false);

  useEffect(() => {
    fetchTechnicians();
  }, []);

  const fetchTechnicians = async () => {
    setLoading(true);
    try {
      const response = await getTechnicians();
      setTechnicians(response.data || []);
    } catch (error) {
      console.error('Error fetching technicians:', error);
      toast.error('Failed to load technicians');
    } finally {
      setLoading(false);
    }
  };

  const viewTechnicianDetails = async (technician) => {
    setSelectedTechnician(technician);
    setShowDetailsModal(true);
    
    // Fetch technician's issues
    setIssuesLoading(true);
    try {
      const response = await getAllIssues({
        assignedTo: technician.id,
        page: 0,
        size: 10,
        sortBy: 'createdAt',
        sortDir: 'DESC'
      });
      setTechnicianIssues(response.data.content || []);
    } catch (error) {
      console.error('Error fetching technician issues:', error);
    } finally {
      setIssuesLoading(false);
    }
  };

  // Filter technicians based on search
  const filteredTechnicians = technicians.filter(tech =>
    tech.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tech.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (tech.employeeId && tech.employeeId.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (tech.department && tech.department.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  // Calculate technician workload stats
  const getTechnicianStats = (tech) => {
    // These would typically come from the API, but we'll calculate from available data
    return {
      totalAssigned: tech.assignedIssuesCount || 0,
      inProgress: tech.inProgressIssuesCount || 0,
      resolved: tech.resolvedIssuesCount || 0,
      avgResolutionTime: tech.averageResolutionTime || 0,
      slaCompliance: tech.slaCompliance || 0
    };
  };

  // Calculate overall statistics
  const stats = {
    total: technicians.length,
    active: technicians.filter(t => t.isActive !== false).length,
    totalAssigned: technicians.reduce((sum, t) => sum + (t.assignedIssuesCount || 0), 0),
    avgWorkload: technicians.length > 0
      ? (technicians.reduce((sum, t) => sum + (t.assignedIssuesCount || 0), 0) / technicians.length).toFixed(1)
      : 0
  };

  // Get workload indicator color
  const getWorkloadColor = (count) => {
    if (count === 0) return 'bg-gray-100 text-gray-800';
    if (count <= 5) return 'bg-green-100 text-green-800';
    if (count <= 10) return 'bg-yellow-100 text-yellow-800';
    if (count <= 15) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  };

  const getWorkloadLabel = (count) => {
    if (count === 0) return 'No Load';
    if (count <= 5) return 'Light';
    if (count <= 10) return 'Moderate';
    if (count <= 15) return 'Heavy';
    return 'Overloaded';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Technician Management</h1>
          <p className="text-gray-600 mt-1">
            Monitor technician workload and performance
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-50 to-blue-100 hover:shadow-md">
          <div className="flex items-center gap-4">
            <div className="bg-blue-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-900"><AnimatedCounter value={stats.total} /></div>
              <div className="text-sm text-blue-700">Total Technicians</div>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-green-50 to-green-100 hover:shadow-md">
          <div className="flex items-center gap-4">
            <div className="bg-green-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-green-900"><AnimatedCounter value={stats.active} /></div>
              <div className="text-sm text-green-700">Active</div>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={2} hover className="card bg-gradient-to-br from-purple-50 to-purple-100 hover:shadow-md">
          <div className="flex items-center gap-4">
            <div className="bg-purple-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-purple-900"><AnimatedCounter value={stats.totalAssigned} /></div>
              <div className="text-sm text-purple-700">Total Assigned</div>
            </div>
          </div>
        </AnimatedCard>

        <AnimatedCard index={3} hover className="card bg-gradient-to-br from-orange-50 to-orange-100 hover:shadow-md">
          <div className="flex items-center gap-4">
            <div className="bg-orange-600 text-white p-3 rounded-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-900"><AnimatedCounter value={stats.avgWorkload} /></div>
              <div className="text-sm text-orange-700">Avg Workload</div>
            </div>
          </div>
        </AnimatedCard>
      </div>

      {/* Search */}
      <div className="card">
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search technicians by name, email, or employee ID..."
          className="input"
        />
      </div>

      {/* Technicians List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredTechnicians.length === 0 ? (
        <div className="card">
          <EmptyState
            type={searchTerm ? 'no-results' : 'no-data'}
            title="No technicians found"
            message={searchTerm ? 'Try a different search term' : 'No technicians available in the system'}
            actionLabel={null}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTechnicians.map((technician, idx) => {
            const stats = getTechnicianStats(technician);
            return (
              <AnimatedCard key={technician.id} index={idx} hover className="card hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="flex-shrink-0 transition-transform duration-200 hover:scale-105">
                    {technician.profileImage ? (
                      <img
                        className="h-16 w-16 rounded-full object-cover"
                        src={technician.profileImage}
                        alt={technician.name}
                      />
                    ) : (
                      <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                        {technician.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{technician.name}</h3>
                    <p className="text-sm text-gray-500 truncate">{technician.email}</p>
                    <div className="flex items-center gap-2 mt-2">
                      {technician.isActive !== false ? (
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          Active
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                          Inactive
                        </span>
                      )}
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getWorkloadColor(stats.totalAssigned)}`}>
                        {getWorkloadLabel(stats.totalAssigned)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="grid grid-cols-3 gap-4 text-center">
                    <div>
                      <div className="text-xl font-bold text-gray-900">{stats.totalAssigned}</div>
                      <div className="text-xs text-gray-500">Assigned</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-yellow-600">{stats.inProgress}</div>
                      <div className="text-xs text-gray-500">In Progress</div>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-green-600">{stats.resolved}</div>
                      <div className="text-xs text-gray-500">Resolved</div>
                    </div>
                  </div>
                </div>

                {/* Department */}
                {technician.department && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-gray-600">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <span>{technician.department}</span>
                  </div>
                )}

                {/* View Details Button */}
                <button
                  onClick={() => viewTechnicianDetails(technician)}
                  className="mt-4 w-full btn btn-secondary text-sm"
                >
                  View Details
                </button>
              </AnimatedCard>
            );
          })}
        </div>
      )}

      {/* Technician Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Technician Details"
      >
        {selectedTechnician && (
          <div className="space-y-6">
            {/* Profile Section */}
            <div className="flex items-center gap-4 pb-4 border-b">
              <div className="h-20 w-20 flex-shrink-0">
                {selectedTechnician.profileImage ? (
                  <img
                    className="h-20 w-20 rounded-full object-cover"
                    src={selectedTechnician.profileImage}
                    alt={selectedTechnician.name}
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
                    {selectedTechnician.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900">{selectedTechnician.name}</h3>
                <p className="text-sm text-gray-500">{selectedTechnician.email}</p>
                <div className="flex gap-2 mt-2">
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                    Technician
                  </span>
                  {selectedTechnician.isActive !== false ? (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
                      Inactive
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 uppercase">Employee ID</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedTechnician.employeeId || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase">Department</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedTechnician.department || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase">Phone</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedTechnician.phone || 'N/A'}
                </p>
              </div>
              <div>
                <label className="text-xs text-gray-500 uppercase">Joined</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedTechnician.createdAt 
                    ? formatRelativeTime(selectedTechnician.createdAt)
                    : 'N/A'}
                </p>
              </div>
            </div>

            {/* Workload Stats */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Workload Overview</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">
                    {getTechnicianStats(selectedTechnician).totalAssigned}
                  </div>
                  <div className="text-xs text-gray-600">Total Assigned</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-yellow-600">
                    {getTechnicianStats(selectedTechnician).inProgress}
                  </div>
                  <div className="text-xs text-gray-600">In Progress</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {getTechnicianStats(selectedTechnician).resolved}
                  </div>
                  <div className="text-xs text-gray-600">Resolved</div>
                </div>
              </div>
            </div>

            {/* Recent Issues */}
            <div>
              <div className="flex justify-between items-center mb-3">
                <h4 className="font-semibold text-gray-900">Recent Assigned Issues</h4>
                <Link
                  to={`${getIssuesListRoute(user?.role)}?assignedTo=${selectedTechnician.id}`}
                  className="text-sm text-blue-600 hover:text-blue-800"
                  onClick={() => setShowDetailsModal(false)}
                >
                  View All →
                </Link>
              </div>
              
              {issuesLoading ? (
                <div className="flex justify-center py-8">
                  <LoadingSpinner size="sm" />
                </div>
              ) : technicianIssues.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  No issues assigned yet
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {technicianIssues.map(issue => (
                    <Link
                      key={issue.id}
                      to={getIssueDetailsRoute(user?.role, issue.id)}
                      onClick={() => setShowDetailsModal(false)}
                      className="block p-3 bg-gray-50 rounded hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {issue.title}
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            {issue.issueId} • {formatRelativeTime(issue.createdAt)}
                          </p>
                        </div>
                        <span className={`text-xs px-2 py-1 rounded ${
                          issue.status === 'RESOLVED' ? 'bg-green-100 text-green-800' :
                          issue.status === 'IN_PROGRESS' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {issue.status?.replace('_', ' ')}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="btn btn-secondary"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Technicians;
