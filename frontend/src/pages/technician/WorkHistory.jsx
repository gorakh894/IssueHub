import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getAllIssues } from '../../services/issueService';
import { STATUS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';
import { CheckCircle2, Star, Calendar } from 'lucide-react';

const WorkHistory = () => {
  const { user } = useAuth();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  useEffect(() => {
    fetchHistory();
  }, [statusFilter, fromDate, toDate]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      const baseParams = {
        assignedTo: user.id,
        page: 0,
        size: 50,
        sortBy: 'updatedAt',
        sortDir: 'DESC',
      };
      if (fromDate) baseParams.fromDate = fromDate;
      if (toDate) baseParams.toDate = toDate;

      if (statusFilter === STATUS.RESOLVED || statusFilter === STATUS.CLOSED) {
        const res = await getAllIssues({ ...baseParams, status: statusFilter });
        setIssues(res.data?.content || []);
      } else {
        const [resolvedRes, closedRes] = await Promise.all([
          getAllIssues({ ...baseParams, status: STATUS.RESOLVED }),
          getAllIssues({ ...baseParams, status: STATUS.CLOSED }),
        ]);
        const merged = [
          ...(resolvedRes.data?.content || []),
          ...(closedRes.data?.content || []),
        ].sort((a, b) => new Date(b.resolvedAt || b.updatedAt) - new Date(a.resolvedAt || a.updatedAt));
        setIssues(merged);
      }
    } catch (error) {
      console.error('Error fetching technician work history:', error);
      toast.error('Failed to load work history');
    } finally {
      setLoading(false);
    }
  };

  const ratedIssues = issues.filter((item) => item.feedback?.rating);
  const avgRating =
    ratedIssues.length > 0
      ? (ratedIssues.reduce((sum, item) => sum + item.feedback.rating, 0) / ratedIssues.length).toFixed(1)
      : 'N/A';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Work History</h1>
          <p className="text-gray-600 mt-1">
            Completed resolutions, work proof, and reporter feedback
          </p>
        </div>
        <Link to="/technician/issues" className="btn btn-secondary">
          Back to Active Queue
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <AnimatedCard index={0} hover className="card flex items-center justify-between hover:shadow-md">
          <div>
            <p className="text-sm text-gray-500">Completed Issues</p>
            <p className="text-2xl font-bold text-gray-900 mt-1"><AnimatedCounter value={issues.length} /></p>
          </div>
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </AnimatedCard>
        <AnimatedCard index={1} hover className="card flex items-center justify-between hover:shadow-md">
          <div>
            <p className="text-sm text-gray-500">Confirmed Closed</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              <AnimatedCounter value={issues.filter((i) => i.status === STATUS.CLOSED).length} />
            </p>
          </div>
          <Calendar className="w-8 h-8 text-blue-500" />
        </AnimatedCard>
        <AnimatedCard index={2} hover className="card flex items-center justify-between hover:shadow-md">
          <div>
            <p className="text-sm text-gray-500">Average Feedback Rating</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {avgRating === 'N/A' ? 'N/A' : <><AnimatedCounter value={avgRating} /> / 5</>}
            </p>
          </div>
          <Star className="w-8 h-8 text-amber-500" />
        </AnimatedCard>
      </div>

      {/* Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Completion Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="ALL">All Completed (Resolved & Closed)</option>
              <option value={STATUS.RESOLVED}>Awaiting Confirmation (Resolved)</option>
              <option value={STATUS.CLOSED}>Confirmed Closed</option>
            </select>
          </div>
          <div>
            <label className="label">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="input"
            />
          </div>
          <div>
            <label className="label">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="input"
            />
          </div>
        </div>
      </div>

      {/* History List */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : issues.length === 0 ? (
        <div className="card">
          <EmptyState
            type="no-results"
            title="No completed work history"
            message="No completed issues match the selected filters."
            actionLabel={null}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {issues.map((issue, idx) => (
            <AnimatedCard key={issue.id} index={idx} hover className="card space-y-3 hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded text-gray-700">
                    {issue.issueId}
                  </span>
                  <StatusBadge status={issue.status} />
                  <PriorityBadge priority={issue.priority} />
                </div>
                <span className="text-xs text-gray-500">
                  Resolved: {formatDate(issue.resolvedAt || issue.updatedAt)}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <Link
                    to={`/technician/issues/${issue.id}`}
                    className="text-lg font-semibold text-gray-900 hover:text-primary-600"
                  >
                    {issue.title}
                  </Link>
                  <p className="text-sm text-gray-600 mt-1">
                    {issue.resolution?.summary || issue.description}
                  </p>
                </div>
                <Link
                  to={`/technician/issues/${issue.id}`}
                  className="btn btn-secondary text-sm self-start"
                >
                  View Details
                </Link>
              </div>

              {issue.resolution?.workDetails && (
                <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-3 text-sm text-emerald-900">
                  <span className="font-medium">Work Notes: </span>
                  {issue.resolution.workDetails}
                </div>
              )}

              {issue.resolution?.workPhotos?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {issue.resolution.workPhotos.map((photo, idx) => (
                    <a
                      key={idx}
                      href={photo}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-16 h-16 rounded-lg overflow-hidden border border-gray-200"
                    >
                      <img src={photo} alt="Work proof" className="w-full h-full object-cover" />
                    </a>
                  ))}
                </div>
              )}

              {issue.feedback && (
                <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm text-blue-900 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong>Reporter Feedback:</strong>{' '}
                    {issue.feedback.comment || 'Confirmed completion'}
                  </span>
                  {issue.feedback.rating && (
                    <span className="font-semibold text-amber-600">
                      Rating: {issue.feedback.rating} / 5
                    </span>
                  )}
                </div>
              )}
            </AnimatedCard>
          ))}
        </div>
      )}
    </div>
  );
};

export default WorkHistory;
