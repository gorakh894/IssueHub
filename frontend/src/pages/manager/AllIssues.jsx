import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAllIssues, searchIssues, assignIssue, updateIssueStatus, updateIssuePriority, reviewIssue } from '../../services/issueService';
import { getTechnicians } from '../../services/userService';
import { getAllCategories } from '../../services/categoryService';
import { getAllDepartments } from '../../services/departmentService';
import { getAllBuildings } from '../../services/buildingService';
import { STATUS, PRIORITY, PAGINATION, getIssueDetailsRoute } from '../../utils/constants';
import {
  debounce,
  formatRelativeTime,
  getSLAStatus,
  getIssueCategoryName,
  getIssueReporterName,
  getIssueAssigneeName,
  getIssueAssigneeId
} from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';

const AllIssues = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [technicians, setTechnicians] = useState([]);
  const [categories, setCategories] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    status: searchParams.get('status') || '',
    priority: searchParams.get('priority') || '',
    categoryId: searchParams.get('categoryId') || '',
    departmentId: searchParams.get('departmentId') || '',
    buildingId: searchParams.get('buildingId') || '',
    assignedTo: searchParams.get('assignedTo') || '',
    slaBreached: searchParams.get('slaBreached') || '',
    escalated: searchParams.get('escalated') || '',
    fromDate: '',
    toDate: '',
    page: 0,
    size: PAGINATION.DEFAULT_SIZE
  });
  const [pagination, setPagination] = useState({
    totalPages: 0,
    totalElements: 0,
    currentPage: 0
  });

  // Modal states
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showPriorityModal, setShowPriorityModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewApproved, setReviewApproved] = useState(true);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedTechnician, setSelectedTechnician] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('');
  const [actionComment, setActionComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [filters]);

  const fetchInitialData = async () => {
    try {
      const [techResponse, catResponse, deptResponse, bldgResponse] = await Promise.all([
        getTechnicians(),
        getAllCategories(),
        getAllDepartments(true),
        getAllBuildings(true)
      ]);
      setTechnicians(techResponse.data || []);
      setCategories(catResponse.data || []);
      setDepartments(deptResponse.data || []);
      setBuildings(bldgResponse.data || []);
    } catch (error) {
      console.error('Error fetching initial data:', error);
      toast.error('Failed to load filters data');
    }
  };

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        size: filters.size,
        sortBy: 'createdAt',
        sortDir: 'DESC'
      };

      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      if (filters.departmentId) params.departmentId = filters.departmentId;
      if (filters.buildingId) params.buildingId = filters.buildingId;
      if (filters.assignedTo) params.assignedTo = filters.assignedTo;
      if (filters.slaBreached !== '') params.slaBreached = filters.slaBreached === 'true';
      if (filters.escalated !== '') params.escalated = filters.escalated === 'true';
      if (filters.fromDate) params.fromDate = filters.fromDate;
      if (filters.toDate) params.toDate = filters.toDate;

      const response = await getAllIssues(params);
      setIssues(response.data.content || []);
      setPagination({
        totalPages: response.data.totalPages,
        totalElements: response.data.totalElements,
        currentPage: response.data.number
      });
    } catch (error) {
      console.error('Error fetching issues:', error);
      toast.error('Failed to load issues');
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
      const response = await searchIssues(keyword, filters.page, filters.size);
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
      categoryId: '',
      departmentId: '',
      buildingId: '',
      assignedTo: '',
      slaBreached: '',
      escalated: '',
      fromDate: '',
      toDate: '',
      page: 0,
      size: PAGINATION.DEFAULT_SIZE
    });
  };

  // Assign issue to technician
  const openAssignModal = (issue) => {
    setSelectedIssue(issue);
    setSelectedTechnician(getIssueAssigneeId(issue) || '');
    setActionComment('');
    setShowAssignModal(true);
  };

  const handleAssign = async () => {
    if (!selectedTechnician) {
      toast.error('Please select a technician');
      return;
    }

    setActionLoading(true);
    try {
      await assignIssue(selectedIssue.id, selectedTechnician, actionComment);
      toast.success('Issue assigned successfully');
      setShowAssignModal(false);
      fetchIssues();
    } catch (error) {
      console.error('Error assigning issue:', error);
      toast.error(error.response?.data?.message || 'Failed to assign issue');
    } finally {
      setActionLoading(false);
    }
  };

  // Update status
  const openStatusModal = (issue) => {
    setSelectedIssue(issue);
    setSelectedStatus(issue.status);
    setActionComment('');
    setShowStatusModal(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedStatus) {
      toast.error('Please select a status');
      return;
    }

    setActionLoading(true);
    try {
      await updateIssueStatus(selectedIssue.id, selectedStatus, actionComment);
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

  // Update priority
  const openPriorityModal = (issue) => {
    setSelectedIssue(issue);
    setSelectedPriority(issue.priority);
    setActionComment('');
    setShowPriorityModal(true);
  };

  const handlePriorityUpdate = async () => {
    if (!selectedPriority) {
      toast.error('Please select a priority');
      return;
    }

    setActionLoading(true);
    try {
      await updateIssuePriority(selectedIssue.id, selectedPriority, actionComment);
      toast.success('Priority updated successfully');
      setShowPriorityModal(false);
      fetchIssues();
    } catch (error) {
      console.error('Error updating priority:', error);
      toast.error(error.response?.data?.message || 'Failed to update priority');
    } finally {
      setActionLoading(false);
    }
  };

  const openReviewModal = (issue) => {
    setSelectedIssue(issue);
    setReviewApproved(true);
    setActionComment('');
    setShowReviewModal(true);
  };

  const handleReviewSubmit = async () => {
    if (!reviewApproved && !actionComment.trim()) {
      toast.error('Please enter a rejection reason');
      return;
    }

    setActionLoading(true);
    try {
      await reviewIssue(selectedIssue.id, reviewApproved, actionComment);
      toast.success(reviewApproved ? 'Issue approved' : 'Issue rejected');
      setShowReviewModal(false);
      fetchIssues();
    } catch (error) {
      console.error('Error reviewing issue:', error);
      toast.error(error.response?.data?.message || 'Failed to review issue');
    } finally {
      setActionLoading(false);
    }
  };

  const hasActiveFilters =
    filters.status ||
    filters.priority ||
    filters.categoryId ||
    filters.departmentId ||
    filters.buildingId ||
    filters.assignedTo ||
    filters.slaBreached !== '' ||
    filters.escalated !== '' ||
    filters.fromDate ||
    filters.toDate ||
    searchTerm;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">All Issues</h1>
          <p className="text-gray-600 mt-1">
            {pagination.totalElements} issue(s) found
          </p>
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
              placeholder="Search issues by title or description..."
              className="input"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label">Status</label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                className="input"
              >
                <option value="">All Statuses</option>
                <option value={STATUS.REPORTED}>Reported</option>
                <option value={STATUS.UNDER_REVIEW}>Under Review</option>
                <option value={STATUS.ASSIGNED}>Assigned</option>
                <option value={STATUS.IN_PROGRESS}>In Progress</option>
                <option value={STATUS.RESOLVED}>Resolved</option>
                <option value={STATUS.CLOSED}>Closed</option>
                <option value={STATUS.REOPENED}>Reopened</option>
                <option value={STATUS.ON_HOLD}>On Hold</option>
                <option value={STATUS.CANCELLED}>Cancelled</option>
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
                <option value={PRIORITY.LOW}>⬇️ Low</option>
                <option value={PRIORITY.MEDIUM}>➡️ Medium</option>
                <option value={PRIORITY.HIGH}>⬆️ High</option>
                <option value={PRIORITY.CRITICAL}>🔥 Critical</option>
              </select>
            </div>

            <div>
              <label className="label">Category</label>
              <select
                value={filters.categoryId}
                onChange={(e) => handleFilterChange('categoryId', e.target.value)}
                className="input"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Assigned To</label>
              <select
                value={filters.assignedTo}
                onChange={(e) => handleFilterChange('assignedTo', e.target.value)}
                className="input"
              >
                <option value="">All Technicians</option>
                <option value="unassigned">Unassigned</option>
                {technicians.map(tech => (
                  <option key={tech.id} value={tech.id}>{tech.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Department</label>
              <select
                value={filters.departmentId}
                onChange={(e) => handleFilterChange('departmentId', e.target.value)}
                className="input"
              >
                <option value="">All Departments</option>
                {departments.map(dept => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Building</label>
              <select
                value={filters.buildingId}
                onChange={(e) => handleFilterChange('buildingId', e.target.value)}
                className="input"
              >
                <option value="">All Buildings</option>
                {buildings.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">SLA Status</label>
              <select
                value={filters.slaBreached}
                onChange={(e) => handleFilterChange('slaBreached', e.target.value)}
                className="input"
              >
                <option value="">All SLA States</option>
                <option value="true">SLA Breached Only</option>
                <option value="false">Within SLA</option>
              </select>
            </div>

            <div>
              <label className="label">Escalation</label>
              <select
                value={filters.escalated}
                onChange={(e) => handleFilterChange('escalated', e.target.value)}
                className="input"
              >
                <option value="">All Issues</option>
                <option value="true">Escalated Only</option>
                <option value="false">Not Escalated</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">Created From</label>
              <input
                type="date"
                value={filters.fromDate}
                onChange={(e) => handleFilterChange('fromDate', e.target.value)}
                className="input"
              />
            </div>

            <div>
              <label className="label">Created To</label>
              <input
                type="date"
                value={filters.toDate}
                onChange={(e) => handleFilterChange('toDate', e.target.value)}
                className="input"
              />
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="flex-1">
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

              {hasActiveFilters && (
                <button onClick={clearFilters} className="btn btn-secondary">
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Issues Table */}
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
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No issues found</h3>
          <p className="text-gray-500">
            {hasActiveFilters
              ? 'Try adjusting your filters or search term'
              : 'No issues have been reported yet'}
          </p>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Issue ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Reporter
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priority
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assigned To
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  SLA
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {issues.map((issue) => {
                const slaStatus = getSLAStatus(issue.slaDeadline);
                return (
                  <tr key={issue.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <Link
                        to={getIssueDetailsRoute(user?.role, issue.id)}
                        className="text-sm font-mono text-blue-600 hover:text-blue-800"
                      >
                        {issue.issueId}
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <div className="max-w-xs">
                        <Link
                          to={getIssueDetailsRoute(user?.role, issue.id)}
                          className="text-sm font-medium text-gray-900 hover:text-blue-600"
                        >
                          {issue.title}
                        </Link>
                        {getIssueCategoryName(issue) && (
                          <div className="text-xs text-gray-500 mt-1">
                            {getIssueCategoryName(issue)}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {getIssueReporterName(issue)}
                      </div>
                      {issue.reportedBy?.department && (
                        <div className="text-xs text-gray-500">
                          {issue.reportedBy.department}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <StatusBadge status={issue.status} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <PriorityBadge priority={issue.priority} />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {getIssueAssigneeName(issue) || (
                          <span className="text-gray-400 italic">Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {issue.slaDeadline && (
                        <span
                          className={`text-xs font-medium ${
                            slaStatus.isBreached ? 'text-red-600' : 'text-green-600'
                          }`}
                        >
                          {slaStatus.text}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatRelativeTime(issue.createdAt)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-2">
                        {(issue.status === STATUS.REPORTED || issue.status === STATUS.UNDER_REVIEW) && (
                          <button
                            onClick={() => openReviewModal(issue)}
                            className="text-purple-600 hover:text-purple-900"
                            title="Review (Approve / Reject)"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                            </svg>
                          </button>
                        )}
                        <button
                          onClick={() => openAssignModal(issue)}
                          className="text-blue-600 hover:text-blue-900"
                          title="Assign to technician"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => openStatusModal(issue)}
                          className="text-green-600 hover:text-green-900"
                          title="Update status"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => openPriorityModal(issue)}
                          className="text-orange-600 hover:text-orange-900"
                          title="Update priority"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 11.5V14m0-2.5v-6a1.5 1.5 0 113 0m-3 6a1.5 1.5 0 00-3 0v2a7.5 7.5 0 0015 0v-5a1.5 1.5 0 00-3 0m-6-3V11m0-5.5v-1a1.5 1.5 0 013 0v1m0 0V11m0-5.5a1.5 1.5 0 013 0v3m0 0V11" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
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

      {/* Assign Modal */}
      <Modal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title="Assign Issue to Technician"
      >
        <div className="space-y-4">
          {selectedIssue && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm font-medium text-gray-900">{selectedIssue.title}</p>
              <p className="text-xs text-gray-500 mt-1">{selectedIssue.issueId}</p>
            </div>
          )}

          <div>
            <label className="label">Select Technician *</label>
            <select
              value={selectedTechnician}
              onChange={(e) => setSelectedTechnician(e.target.value)}
              className="input"
              disabled={actionLoading}
            >
              <option value="">-- Select Technician --</option>
              {technicians.map(tech => (
                <option key={tech.id} value={tech.id}>
                  {tech.name} - {tech.department}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Comment (Optional)</label>
            <textarea
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
              placeholder="Add a comment about this assignment..."
              className="input"
              rows="3"
              disabled={actionLoading}
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowAssignModal(false)}
              className="btn btn-secondary"
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleAssign}
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Assigning...' : 'Assign'}
            </button>
          </div>
        </div>
      </Modal>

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
              <option value={STATUS.REPORTED}>Reported</option>
              <option value={STATUS.UNDER_REVIEW}>Under Review</option>
              <option value={STATUS.ASSIGNED}>Assigned</option>
              <option value={STATUS.IN_PROGRESS}>In Progress</option>
              <option value={STATUS.RESOLVED}>Resolved</option>
              <option value={STATUS.CLOSED}>Closed</option>
              <option value={STATUS.REOPENED}>Reopened</option>
              <option value={STATUS.ON_HOLD}>On Hold</option>
              <option value={STATUS.CANCELLED}>Cancelled</option>
            </select>
          </div>

          <div>
            <label className="label">Comment (Optional)</label>
            <textarea
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
              placeholder="Add a comment about this status change..."
              className="input"
              rows="3"
              disabled={actionLoading}
            />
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

      {/* Priority Update Modal */}
      <Modal
        isOpen={showPriorityModal}
        onClose={() => setShowPriorityModal(false)}
        title="Update Issue Priority"
      >
        <div className="space-y-4">
          {selectedIssue && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm font-medium text-gray-900">{selectedIssue.title}</p>
              <p className="text-xs text-gray-500 mt-1">
                Current: <PriorityBadge priority={selectedIssue.priority} />
              </p>
            </div>
          )}

          <div>
            <label className="label">New Priority *</label>
            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="input"
              disabled={actionLoading}
            >
              <option value={PRIORITY.LOW}>⬇️ Low</option>
              <option value={PRIORITY.MEDIUM}>➡️ Medium</option>
              <option value={PRIORITY.HIGH}>⬆️ High</option>
              <option value={PRIORITY.CRITICAL}>🔥 Critical</option>
            </select>
          </div>

          <div>
            <label className="label">Comment (Optional)</label>
            <textarea
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
              placeholder="Add a comment about this priority change..."
              className="input"
              rows="3"
              disabled={actionLoading}
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowPriorityModal(false)}
              className="btn btn-secondary"
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              onClick={handlePriorityUpdate}
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Updating...' : 'Update Priority'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Review Modal */}
      <Modal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        title="Review Complaint"
      >
        <div className="space-y-4">
          {selectedIssue && (
            <div className="bg-gray-50 p-3 rounded">
              <p className="text-sm font-medium text-gray-900">{selectedIssue.title}</p>
              <p className="text-xs text-gray-500 mt-1">{selectedIssue.issueId}</p>
            </div>
          )}

          <div>
            <label className="label">Decision</label>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setReviewApproved(true)}
                className={`flex-1 py-2 px-3 rounded-lg border font-medium ${
                  reviewApproved
                    ? 'bg-green-50 border-green-500 text-green-700'
                    : 'bg-white border-gray-300 text-gray-700'
                }`}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => setReviewApproved(false)}
                className={`flex-1 py-2 px-3 rounded-lg border font-medium ${
                  !reviewApproved
                    ? 'bg-red-50 border-red-500 text-red-700'
                    : 'bg-white border-gray-300 text-gray-700'
                }`}
              >
                Reject
              </button>
            </div>
          </div>

          <div>
            <label className="label">
              {reviewApproved ? 'Review Note (Optional)' : 'Rejection Reason *'}
            </label>
            <textarea
              value={actionComment}
              onChange={(e) => setActionComment(e.target.value)}
              placeholder={reviewApproved ? 'Optional note...' : 'Explain why this complaint is rejected...'}
              className="input"
              rows="3"
              disabled={actionLoading}
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowReviewModal(false)}
              className="btn btn-secondary"
              disabled={actionLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleReviewSubmit}
              className="btn btn-primary"
              disabled={actionLoading}
            >
              {actionLoading ? 'Submitting...' : reviewApproved ? 'Approve Issue' : 'Reject Issue'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AllIssues;
