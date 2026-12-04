import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAllIssues, recommendTechnician, escalateIssue } from '../../services/issueService';
import { getTechnicians } from '../../services/userService';
import { STATUS, PRIORITY, PAGINATION, getIssueDetailsRoute } from '../../utils/constants';
import { formatRelativeTime, getSLAStatus, getIssueReporterName, getIssueAssigneeName } from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';

const DepartmentIssues = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [technicians, setTechnicians] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', priority: '', page: 0, size: PAGINATION.DEFAULT_SIZE });
  const [pagination, setPagination] = useState({ totalPages: 0, totalElements: 0, currentPage: 0 });

  const [selectedIssue, setSelectedIssue] = useState(null);
  const [showRecommendModal, setShowRecommendModal] = useState(false);
  const [showEscalateModal, setShowEscalateModal] = useState(false);
  const [techId, setTechId] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getTechnicians(true)
      .then((res) => setTechnicians(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchIssues();
  }, [filters]);

  const fetchIssues = async () => {
    setLoading(true);
    try {
      const params = { page: filters.page, size: filters.size, sortBy: 'createdAt', sortDir: 'DESC' };
      if (user?.departmentId) params.departmentId = user.departmentId;
      if (filters.status) params.status = filters.status;
      if (filters.priority) params.priority = filters.priority;

      const res = await getAllIssues(params);
      setIssues(res.data?.content || []);
      setPagination({
        totalPages: res.data?.totalPages || 0,
        totalElements: res.data?.totalElements || 0,
        currentPage: res.data?.number || 0
      });
    } catch (error) {
      toast.error('Failed to load department issues');
    } finally {
      setLoading(false);
    }
  };

  const handleRecommend = async () => {
    if (!techId) {
      toast.error('Please select a technician');
      return;
    }
    setSubmitting(true);
    try {
      await recommendTechnician(selectedIssue.id, techId, note);
      toast.success('Technician recommendation sent to Admins');
      setShowRecommendModal(false);
      fetchIssues();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to recommend technician');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEscalate = async () => {
    setSubmitting(true);
    try {
      await escalateIssue(selectedIssue.id, note);
      toast.success('Issue escalated');
      setShowEscalateModal(false);
      fetchIssues();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to escalate issue');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Department Issues</h1>
        <p className="text-gray-600 mt-1">
          {user?.department ? `${user.department} • ` : ''}{pagination.totalElements} issue(s)
        </p>
      </div>

      <div className="card grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="label">Status</label>
          <select
            value={filters.status}
            onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value, page: 0 }))}
            className="input"
          >
            <option value="">All Statuses</option>
            {Object.values(STATUS).map(s => (
              <option key={s} value={s}>{s.replace('_', ' ')}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Priority</label>
          <select
            value={filters.priority}
            onChange={(e) => setFilters(prev => ({ ...prev, priority: e.target.value, page: 0 }))}
            className="input"
          >
            <option value="">All Priorities</option>
            {Object.values(PRIORITY).map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : issues.length === 0 ? (
        <div className="card text-center py-12 text-gray-500">No issues found.</div>
      ) : (
        <div className="space-y-4">
          {issues.map((issue) => {
            const sla = getSLAStatus(issue.slaDeadline);
            const assignee = getIssueAssigneeName(issue);
            return (
              <div key={issue.id} className="card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2">
                    <span className="text-xs font-mono text-gray-500">{issue.issueId}</span>
                    <PriorityBadge priority={issue.priority} />
                    <StatusBadge status={issue.status} />
                    {issue.escalated && <span className="badge badge-danger">Escalated</span>}
                    {issue.recommendedTechnicianName && (
                      <span className="badge badge-info">Recommended: {issue.recommendedTechnicianName}</span>
                    )}
                  </div>
                  <Link to={getIssueDetailsRoute(user?.role, issue.id)} className="text-lg font-semibold text-gray-900 hover:text-blue-600">
                    {issue.title}
                  </Link>
                  <p className="text-sm text-gray-600 mt-1">
                    Reporter: {getIssueReporterName(issue)} • Assigned: {assignee || 'Unassigned'} • {formatRelativeTime(issue.createdAt)}
                  </p>
                  {issue.slaDeadline && (
                    <p className={`text-xs font-medium mt-1 ${sla.isBreached ? 'text-red-600' : 'text-green-600'}`}>
                      SLA: {sla.text}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setSelectedIssue(issue);
                      setTechId(issue.recommendedTechnicianId || '');
                      setNote('');
                      setShowRecommendModal(true);
                    }}
                    className="btn btn-secondary text-sm"
                  >
                    Recommend Technician
                  </button>
                  {!issue.escalated && issue.status !== STATUS.CLOSED && issue.status !== STATUS.CANCELLED && (
                    <button
                      onClick={() => {
                        setSelectedIssue(issue);
                        setNote('');
                        setShowEscalateModal(true);
                      }}
                      className="btn btn-secondary text-sm text-red-600"
                    >
                      Escalate
                    </button>
                  )}
                  <Link to={getIssueDetailsRoute(user?.role, issue.id)} className="btn btn-primary text-sm">
                    Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={showRecommendModal} onClose={() => setShowRecommendModal(false)} title="Recommend Technician">
        <div className="space-y-4">
          <div>
            <label className="label">Technician *</label>
            <select value={techId} onChange={(e) => setTechId(e.target.value)} className="input">
              <option value="">-- Select Technician --</option>
              {technicians.map(t => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.assignedIssuesCount ?? 0} assigned)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Note (Optional)</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} className="input" rows="3" />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowRecommendModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleRecommend} disabled={submitting} className="btn btn-primary">
              {submitting ? 'Saving...' : 'Submit Recommendation'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showEscalateModal} onClose={() => setShowEscalateModal(false)} title="Escalate Issue">
        <div className="space-y-4">
          <div>
            <label className="label">Escalation Reason</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Explain why this issue requires immediate escalation..."
              className="input"
              rows="3"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button onClick={() => setShowEscalateModal(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={handleEscalate} disabled={submitting} className="btn btn-primary bg-red-600 hover:bg-red-700">
              {submitting ? 'Escalating...' : 'Confirm Escalation'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default DepartmentIssues;
