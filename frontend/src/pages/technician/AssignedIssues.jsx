import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAllIssues, searchIssues, updateIssueStatus, respondToAssignment } from '../../services/issueService';
import { STATUS, PRIORITY, PAGINATION, getIssueDetailsRoute } from '../../utils/constants';
import {
  debounce,
  formatRelativeTime,
  getSLAStatus,
  getIssueCategoryName,
  getIssueReporterName
} from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';

const AssignedIssues = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    page: 0,
    size: PAGINATION.DEFAULT_SIZE
  });
  const [pagination, setPagination] = useState({
    totalPages: 0,
    totalElements: 0,
    currentPage: 0
  });

  // Modal states
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusComment, setStatusComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  // Quick action states
  const [quickActionLoading, setQuickActionLoading] = useState({});

  useEffect(() => {
    fetchIssues();
  }, [filters]);

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const params = {
        assignedTo: user.id,
        page: filters.page,
        size: filters.size,
        sortBy: 'priority',
        sortDir: 'DESC'
      };

      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;

      const response = await getAllIssues(params);
      setIssues(response.data.content || []);
      setPagination({
        totalPages: response.data.totalPages,
        totalElements: response.data.totalElements,
        currentPage: response.data.number
      });
    } catch (error) {
      console.error('Error fetching issues:', error);
      toast.error('Failed to load assigned issues');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = debounce(async (keyword) => {
    if (!keyword.trim()) {
      fetchIssues();
      return;
    }

    setLoading(true);
    try {
      const response = await searchIssues(keyword, 0, filters.size, { assignedTo: user.id });
      setIssues(response.data.content || []);
      setPagination({
        totalPages: response.data.totalPages,
        totalElements: response.data.totalElements,
        currentPage: response.data.number
      });
    } catch (error) {
      console.error('Error searching issues:', error);
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  }, 500);

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    handleSearch(value);
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      page: 0
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({ ...prev, page: newPage }));
  };

  const clearFilters = () => {
    setSearchTerm('');
    setFilters({
      status: '',
      priority: '',
      page: 0,
      size: PAGINATION.DEFAULT_SIZE
    });
  };

  // Open status update modal
  const openStatusModal = (issue) => {
    setSelectedIssue(issue);
    setSelectedStatus(issue.status);
    setStatusComment('');
    setShowStatusModal(true);
  };

  // Handle status update
  const handleStatusUpdate = async () => {
    if (!selectedStatus) {
      toast.error('Please select a status');
      return;
    }

    setActionLoading(true);
    try {
      await updateIssueStatus(selectedIssue.id, selectedStatus, statusComment);
      toast.success('Status updated successfully');
      setShowStatusModal(false);
      fetchIssues();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setActionLoading(false);
    }
  };

  // Quick status update without modal (for common actions)
  const quickStatusUpdate = async (issueId, newStatus) => {
    setQuickActionLoading(prev => ({ ...prev, [issueId]: true }));
    try {
      await updateIssueStatus(issueId, newStatus, `Status updated to ${newStatus}`);
      toast.success(`Status changed to ${newStatus}`);
      fetchIssues();
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setQuickActionLoading(prev => ({ ...prev, [issueId]: false }));
    }
  };

  // View issue details in modal
  const viewDetails = (issue) => {
    setSelectedIssue(issue);
    setShowDetailsModal(true);
  };

  const handleAssignmentDecision = async (issue, accepted, reason = '') => {
    setQuickActionLoading(prev => ({ ...prev, [issue.id]: true }));
    try {
      await respondToAssignment(issue.id, accepted, reason);
      toast.success(accepted ? 'Assignment accepted' : 'Assignment rejected');
      setShowRejectModal(false);
      setRejectReason('');
      fetchIssues();
    } catch (error) {
      console.error('Error responding to assignment:', error);
      toast.error(error.response?.data?.message || 'Failed to respond to assignment');
    } finally {
      setQuickActionLoading(prev => ({ ...prev, [issue.id]: false }));
    }
  };

  const openRejectModal = (issue) => {
    setSelectedIssue(issue);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const hasActiveFilters = filters.status || filters.priority || searchTerm;

  // Get status options based on current status
  const getStatusOptions = (currentStatus) => {
    const statusFlow = {
      [STATUS.ASSIGNED]: [STATUS.IN_PROGRESS, STATUS.ON_HOLD],
      [STATUS.IN_PROGRESS]: [STATUS.RESOLVED, STATUS.ON_HOLD],
      [STATUS.ON_HOLD]: [STATUS.IN_PROGRESS, STATUS.ASSIGNED],
      [STATUS.RESOLVED]: [STATUS.CLOSED, STATUS.REOPENED],
      [STATUS.REOPENED]: [STATUS.IN_PROGRESS, STATUS.ASSIGNED],
    };
    return statusFlow[currentStatus] || [STATUS.IN_PROGRESS, STATUS.RESOLVED, STATUS.ON_HOLD];
  };

  // Count issues by status
  const getStatusCounts = () => {
    const counts = {
      total: issues.length,
      inProgress: issues.filter(i => i.status === STATUS.IN_PROGRESS).length,
      assigned: issues.filter(i => i.status === STATUS.ASSIGNED).length,
      resolved: issues.filter(i => i.status === STATUS.RESOLVED).length,
      onHold: issues.filter(i => i.status === STATUS.ON_HOLD).length,
    };
    return counts;
  };

  const statusCounts = getStatusCounts();

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Assigned Issues</h1>
        <p className="text-gray-600 mt-1">
          {pagination.totalElements} issue(s) assigned to you
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <div className="card bg-gradient-to-br from-blue-50 to-blue-100">
          <div className="text-2xl font-bold text-blue-900">{statusCounts.total}</div>
          <div className="text-sm text-blue-700">Total Assigned</div>
        </div>
        <div className="card bg-gradient-to-br from-purple-50 to-purple-100">
          <div className="text-2xl font-bold text-purple-900">{statusCounts.assigned}</div>
          <div className="text-sm text-purple-700">New/Assigned</div>
        </div>
        <div className="card bg-gradient-to-br from-yellow-50 to-yellow-100">
          <div className="text-2xl font-bold text-yellow-900">{statusCounts.inProgress}</div>
          <div className="text-sm text-yellow-700">In Progress</div>
        </div>
        <div className="card bg-gradient-to-br from-green-50 to-green-100">
          <div className="text-2xl font-bold text-green-900">{statusCounts.resolved}</div>
          <div className="text-sm text-green-700">Resolved</div>
        </div>
        <div className="card bg-gradient-to-br from-gray-50 to-gray-100">
          <div className="text-2xl font-bold text-gray-900">{statusCounts.onHold}</div>
          <div className="text-sm text-gray-700">On Hold</div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="space-y-4">
          {/* Search Bar */}
          <div>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearchChange}
              placeholder="Search assigned issues by title or description..."
              className="input"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="input"
              >
                <option value="">All Statuses</option>
                <option value={STATUS.ASSIGNED}>Assigned</option>
                <option value={STATUS.IN_PROGRESS}>In Progress</option>
                <option value={STATUS.RESOLVED}>Resolved</option>
                <option value={STATUS.CLOSED}>Closed</option>
                <option value={STATUS.REOPENED}>Reopened</option>
                <option value={STATUS.ON_HOLD}>On Hold</option>
              </select>
            </div>

            <div>
              <label className="label">Priority</label>
              <select
                value={filters.priority}
                onChange={(e) => handleFilterChange('priority', e.target.value)}
                className="input"
              >
                <option value="">All Priorities</option>
                <option value={PRIORITY.CRITICAL}>🔥 Critical</option>
                <option value={PRIORITY.HIGH}>⬆️ High</option>
                <option value={PRIORITY.MEDIUM}>➡️ Medium</option>
                <option value={PRIORITY.LOW}>⬇️ Low</option>
              </select>
            </div>

            <div>
              <label className="label">Items per page</label>
              <select
                value={filters.size}
                onChange={(e) => handleFilterChange('size', parseInt(e.target.value))}
                className="input"
              >
                {PAGINATION.SIZE_OPTIONS.map(size => (
                  <option key={size} value={size}>{size}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <div className="flex justify-end">
              <button onClick={clearFilters} className="btn btn-secondary">
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Issues List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : issues.length === 0 ? (
        <div className="card text-center py-12">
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
          <h3 className="text-lg font-medium text-gray-900 mb-2">No issues assigned</h3>
          <p className="text-gray-500">
            {hasActiveFilters
              ? 'Try adjusting your filters or search term'
              : 'You have no issues assigned to you at the moment'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {issues.map(issue => {
            const slaStatus = getSLAStatus(issue.slaDeadline);
            const statusOptions = getStatusOptions(issue.status);
            const isLoading = quickActionLoading[issue.id];

            return (
              <div key={issue.id} className="card hover:shadow-lg transition-shadow">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  {/* Issue Info */}
                  <div className="flex-1">
                    <div className="flex items-start gap-3 mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-xs text-gray-500 font-mono">
                            {issue.issueId}
                          </span>
                          <PriorityBadge priority={issue.priority} />
                          <StatusBadge status={issue.status} />
                          {issue.slaDeadline && (
                            <span
                              className={`text-xs font-medium px-2 py-1 rounded ${
                                slaStatus.isBreached
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-green-100 text-green-800'
                              }`}
                            >
                              {slaStatus.text}
                            </span>
                          )}
                        </div>
                        <Link
                          to={getIssueDetailsRoute(user?.role, issue.id)}
                          className="text-lg font-semibold text-gray-900 hover:text-blue-600"
                        >
                          {issue.title}
                        </Link>
                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                          {issue.description}
                        </p>
                        <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-500">
                          {getIssueCategoryName(issue) && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                              </svg>
                              {getIssueCategoryName(issue)}
                            </span>
                          )}
                          {issue.location && (
                            <span className="flex items-center gap-1">
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                              </svg>
                              {issue.location.building}, Floor {issue.location.floor}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                            Reported by {getIssueReporterName(issue)}
                          </span>
                          <span className="flex items-center gap-1">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            {formatRelativeTime(issue.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 lg:min-w-[200px]">
                    {issue.status === STATUS.ASSIGNED && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleAssignmentDecision(issue, true)}
                          disabled={isLoading}
                          className="btn btn-primary text-xs flex-1"
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => openRejectModal(issue)}
                          disabled={isLoading}
                          className="btn btn-secondary text-xs flex-1 text-red-600"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {(issue.status === STATUS.IN_PROGRESS || issue.status === STATUS.REOPENED) && (
                      <Link
                        to={getIssueDetailsRoute(user?.role, issue.id)}
                        className="btn btn-primary w-full text-sm"
                      >
                        Submit Resolution
                      </Link>
                    )}

                    <button
                      onClick={() => openStatusModal(issue)}
                      className="btn btn-secondary w-full"
                      disabled={isLoading}
                    >
                      Update Status
                    </button>

                    {/* Quick Actions */}
                    <div className="flex gap-2">
                      {statusOptions.slice(0, 2).map(status => (
                        <button
                          key={status}
                          onClick={() => quickStatusUpdate(issue.id, status)}
                          disabled={isLoading}
                          className="btn btn-secondary text-xs flex-1"
                          title={`Quick: ${status.replace('_', ' ')}`}
                        >
                          {isLoading ? (
                            <LoadingSpinner size="xs" />
                          ) : (
                            status === STATUS.IN_PROGRESS ? '▶️ Start' :
                            status === STATUS.RESOLVED ? '✅ Resolve' :
                            status === STATUS.ON_HOLD ? '⏸️ Hold' :
                            status === STATUS.ASSIGNED ? '📋 Assign' :
                            status === STATUS.CLOSED ? '🔒 Close' :
                            status === STATUS.REOPENED ? '🔄 Reopen' :
                            status.replace('_', ' ')
                          )}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => viewDetails(issue)}
                      className="btn btn-secondary w-full text-sm"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && pagination.totalPages > 1 && (
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Page {pagination.currentPage + 1} of {pagination.totalPages}
            </div>
            
            <div className="flex gap-2">
              <button
                onClick={() => handlePageChange(pagination.currentPage - 1)}
                disabled={pagination.currentPage === 0}
                className="btn btn-secondary"
              >
                Previous
              </button>
              
              <div className="flex gap-1">
                {[...Array(pagination.totalPages)].map((_, index) => {
                  if (
                    index === 0 ||
                    index === pagination.totalPages - 1 ||
                    Math.abs(index - pagination.currentPage) <= 1
                  ) {
                    return (
                      <button
                        key={index}
                        onClick={() => handlePageChange(index)}
                        className={`px-3 py-1 rounded ${
                          index === pagination.currentPage
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        }`}
                      >
                        {index + 1}
                      </button>
                    );
                  } else if (
                    index === pagination.currentPage - 2 ||
                    index === pagination.currentPage + 2
                  ) {
                    return <span key={index} className="px-2">...</span>;
                  }
                  return null;
                })}
              </div>
              
              <button
                onClick={() => handlePageChange(pagination.currentPage + 1)}
                disabled={pagination.currentPage === pagination.totalPages - 1}
                className="btn btn-secondary"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Status Update Modal */}
      <Modal
        isOpen={showStatusModal}
        onClose={() => setShowStatusModal(false)}
        title="Update Issue Status"
      >
        <div className="space-y-4">
          {selectedIssue && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm font-medium text-gray-900">{selectedIssue.title}</p>
              <p className="text-xs text-gray-500 mt-1">
                Current: <StatusBadge status={selectedIssue.status} />
              </p>
            </div>
          )}

          <div>
            <label className="label">New Status *</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="input"
              disabled={actionLoading}
            >
              <option value={STATUS.ASSIGNED}>Assigned</option>
              <option value={STATUS.IN_PROGRESS}>In Progress</option>
              <option value={STATUS.RESOLVED}>Resolved</option>
              <option value={STATUS.ON_HOLD}>On Hold</option>
              <option value={STATUS.REOPENED}>Reopened</option>
            </select>
          </div>

          <div>
            <label className="label">Progress Notes / Comment *</label>
            <textarea
              value={statusComment}
              onChange={(e) => setStatusComment(e.target.value)}
              placeholder="Add notes about the work done or reason for status change..."
              className="input"
              rows="4"
              disabled={actionLoading}
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Describe what you've done or any updates on this issue
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowStatusModal(false)}
              className="btn btn-secondary"
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleStatusUpdate}
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Issue Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="Issue Details"
      >
        {selectedIssue && (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{selectedIssue.title}</h3>
              <p className="text-sm text-gray-500 font-mono mt-1">{selectedIssue.issueId}</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500">Status</label>
                <div className="mt-1">
                  <StatusBadge status={selectedIssue.status} />
                </div>
              </div>
              <div>
                <label className="text-xs text-gray-500">Priority</label>
                <div className="mt-1">
                  <PriorityBadge priority={selectedIssue.priority} />
                </div>
              </div>
            </div>

            <div>
              <label className="text-xs text-gray-500">Description</label>
              <p className="text-sm text-gray-900 mt-1">{selectedIssue.description}</p>
            </div>

            {getIssueCategoryName(selectedIssue) && (
              <div>
                <label className="text-xs text-gray-500">Category</label>
                <p className="text-sm text-gray-900 mt-1">{getIssueCategoryName(selectedIssue)}</p>
              </div>
            )}

            {selectedIssue.location && (
              <div>
                <label className="text-xs text-gray-500">Location</label>
                <p className="text-sm text-gray-900 mt-1">
                  {selectedIssue.location.building}, Floor {selectedIssue.location.floor}, {selectedIssue.location.room}
                </p>
              </div>
            )}

            <div>
              <label className="text-xs text-gray-500">Reported By</label>
              <p className="text-sm text-gray-900 mt-1">
                {getIssueReporterName(selectedIssue)}
                {selectedIssue.reportedBy?.department ? ` - ${selectedIssue.reportedBy.department}` : ''}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <label className="text-xs text-gray-500">Created</label>
                <p className="text-gray-900 mt-1">{formatRelativeTime(selectedIssue.createdAt)}</p>
              </div>
              {selectedIssue.slaDeadline && (
                <div>
                  <label className="text-xs text-gray-500">SLA Deadline</label>
                  <p className={`mt-1 font-medium ${
                    getSLAStatus(selectedIssue.slaDeadline).isBreached
                      ? 'text-red-600'
                      : 'text-green-600'
                  }`}>
                    {getSLAStatus(selectedIssue.slaDeadline).text}
                  </p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <Link
                to={getIssueDetailsRoute(user?.role, selectedIssue.id)}
                className="btn btn-primary flex-1"
                onClick={() => setShowDetailsModal(false)}
              >
                View Full Details
              </Link>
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

      {/* Reject Assignment Modal */}
      <Modal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        title="Reject Assignment"
      >
        <div className="space-y-4">
          {selectedIssue && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm font-medium text-gray-900">{selectedIssue.title}</p>
              <p className="text-xs text-gray-500 mt-1">{selectedIssue.issueId}</p>
            </div>
          )}

          <div>
            <label className="label">Reason for Rejection *</label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why you cannot take this assignment..."
              className="input"
              rows="3"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowRejectModal(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                if (!rejectReason.trim()) {
                  toast.error('Please enter a reason');
                  return;
                }
                handleAssignmentDecision(selectedIssue, false, rejectReason);
              }}
              className="btn btn-primary bg-red-600 hover:bg-red-700"
            >
              Confirm Reject
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AssignedIssues;
