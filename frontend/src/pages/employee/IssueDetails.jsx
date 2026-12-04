import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import { DURATION, EASE, TRANSITION } from '../../components/animations/animationVariants';
import {
  getIssueById,
  getIssueComments,
  addIssueComment,
  getIssueHistory,
  reviewIssue,
  respondToAssignment,
  submitResolution,
  confirmResolution,
  reopenIssue
} from '../../services/issueService';
import { uploadMultipleFiles } from '../../services/fileService';
import { STATUS, ROLE, FILE_UPLOAD, getIssuesListRoute } from '../../utils/constants';
import {
  formatDate,
  formatRelativeTime,
  getSLAStatus,
  getIssueCategoryName,
  getIssueReporterName,
  getIssueAssigneeName,
  getIssueReporterId,
  getIssueAssigneeId,
  isValidFileType,
  isValidFileSize,
  formatFileSize
} from '../../utils/helpers';
import StatusBadge from '../../components/StatusBadge';
import PriorityBadge from '../../components/PriorityBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import toast from 'react-hot-toast';

const IssueDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [issue, setIssue] = useState(null);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details'); // details, comments, history

  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [selectedImage, setSelectedImage] = useState(null);
  const [showImageModal, setShowImageModal] = useState(false);

  // Phase 2 workflow modal states
  const [workflowLoading, setWorkflowLoading] = useState(false);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolutionForm, setResolutionForm] = useState({ summary: '', workDetails: '' });
  const [workFiles, setWorkFiles] = useState([]);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmForm, setConfirmForm] = useState({ rating: 5, comment: '' });
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [reasonMode, setReasonMode] = useState('reopen'); // 'reopen' | 'reject_review' | 'reject_assignment'
  const [reasonText, setReasonText] = useState('');

  useEffect(() => {
    fetchIssueData();
  }, [id]);

  const fetchIssueData = async () => {
    setLoading(true);
    try {
      const [issueRes, commentsRes, historyRes] = await Promise.all([
        getIssueById(id),
        getIssueComments(id),
        getIssueHistory(id)
      ]);

      setIssue(issueRes.data);
      setComments(commentsRes.data || []);
      setHistory(historyRes.data || []);
    } catch (error) {
      console.error('Error fetching issue:', error);
      toast.error('Failed to load issue details');
      navigate(getIssuesListRoute(user?.role));
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    
    if (!newComment.trim()) {
      toast.error('Comment cannot be empty');
      return;
    }

    setSubmittingComment(true);
    try {
      const response = await addIssueComment(id, newComment);
      setComments(prev => [...prev, response.data]);
      setNewComment('');
      toast.success('Comment added');
    } catch (error) {
      console.error('Error adding comment:', error);
      toast.error('Failed to add comment');
    } finally {
      setSubmittingComment(false);
    }
  };

  const openImageModal = (imageUrl) => {
    setSelectedImage(imageUrl);
    setShowImageModal(true);
  };

  const handleWorkFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length + workFiles.length > FILE_UPLOAD.MAX_FILES) {
      toast.error(`Maximum ${FILE_UPLOAD.MAX_FILES} work photos allowed`);
      return;
    }
    const valid = files.filter((file) => {
      if (!isValidFileType(file, FILE_UPLOAD.ALLOWED_TYPES)) {
        toast.error(`${file.name}: Invalid image type`);
        return false;
      }
      if (!isValidFileSize(file, FILE_UPLOAD.MAX_SIZE)) {
        toast.error(`${file.name}: Max size ${formatFileSize(FILE_UPLOAD.MAX_SIZE)}`);
        return false;
      }
      return true;
    });
    setWorkFiles((prev) => [...prev, ...valid]);
  };

  const handleApproveReview = async () => {
    setWorkflowLoading(true);
    try {
      await reviewIssue(id, true, 'Approved for resolution');
      toast.success('Issue approved');
      fetchIssueData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to approve issue');
    } finally {
      setWorkflowLoading(false);
    }
  };

  const handleAcceptAssignment = async () => {
    setWorkflowLoading(true);
    try {
      await respondToAssignment(id, true, 'Accepted assignment');
      toast.success('Assignment accepted — issue is now In Progress');
      fetchIssueData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept assignment');
    } finally {
      setWorkflowLoading(false);
    }
  };

  const openReasonAction = (mode) => {
    setReasonMode(mode);
    setReasonText('');
    setShowReasonModal(true);
  };

  const handleReasonSubmit = async () => {
    if (!reasonText.trim()) {
      toast.error('Please enter a reason');
      return;
    }
    setWorkflowLoading(true);
    try {
      if (reasonMode === 'reject_review') {
        await reviewIssue(id, false, reasonText.trim());
        toast.success('Issue rejected');
      } else if (reasonMode === 'reject_assignment') {
        await respondToAssignment(id, false, reasonText.trim());
        toast.success('Assignment rejected');
      } else {
        await reopenIssue(id, reasonText.trim());
        toast.success('Issue reopened');
      }
      setShowReasonModal(false);
      fetchIssueData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Action failed');
    } finally {
      setWorkflowLoading(false);
    }
  };

  const handleSubmitResolution = async (e) => {
    e.preventDefault();
    if (resolutionForm.summary.trim().length < 5 || resolutionForm.workDetails.trim().length < 10) {
      toast.error('Please enter a summary (min 5 chars) and work details (min 10 chars)');
      return;
    }
    setWorkflowLoading(true);
    try {
      let workPhotoUrls = [];
      if (workFiles.length > 0) {
        const uploadRes = await uploadMultipleFiles(workFiles);
        workPhotoUrls = (uploadRes.data || [])
          .map((item) => (typeof item === 'string' ? item : item?.url))
          .filter(Boolean);
      }
      await submitResolution(id, {
        summary: resolutionForm.summary.trim(),
        workDetails: resolutionForm.workDetails.trim(),
        workPhotos: workPhotoUrls
      });
      toast.success('Resolution submitted successfully');
      setShowResolveModal(false);
      setResolutionForm({ summary: '', workDetails: '' });
      setWorkFiles([]);
      fetchIssueData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit resolution');
    } finally {
      setWorkflowLoading(false);
    }
  };

  const handleConfirmResolution = async () => {
    setWorkflowLoading(true);
    try {
      await confirmResolution(id, confirmForm.rating, confirmForm.comment);
      toast.success('Resolution confirmed and issue closed');
      setShowConfirmModal(false);
      fetchIssueData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to confirm resolution');
    } finally {
      setWorkflowLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-96">
        <LoadingSpinner size="xl" />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Issue not found</p>
      </div>
    );
  }

  const slaStatus = getSLAStatus(issue.slaDeadline);
  const issuesListRoute = getIssuesListRoute(user?.role);
  const categoryName = getIssueCategoryName(issue);
  const reporterName = getIssueReporterName(issue);
  const assigneeName = getIssueAssigneeName(issue);
  const isPrivileged = user?.role === ROLE.MANAGER || user?.role === ROLE.ADMIN;
  const isReporter = getIssueReporterId(issue) === user?.id;
  const isAssignedTech = getIssueAssigneeId(issue) === user?.id;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-600">
        <Link to={issuesListRoute} className="hover:text-blue-600">
          Issues
        </Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{issue.issueId}</span>
      </nav>

      {/* Header */}
      <div className="card">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="text-sm text-gray-500 font-mono">{issue.issueId}</span>
              <PriorityBadge priority={issue.priority} />
              <StatusBadge status={issue.status} />
              {issue.reviewStatus && (
                <span className={`badge ${
                  issue.reviewStatus === 'APPROVED' ? 'badge-success' :
                  issue.reviewStatus === 'REJECTED' ? 'badge-danger' : 'badge-warning'
                }`}>
                  Review: {issue.reviewStatus}
                </span>
              )}
              {issue.slaBreached && (
                <span className="badge badge-danger">SLA Breached</span>
              )}
            </div>
            <h1 className="text-3xl font-bold text-gray-900">{issue.title}</h1>
          </div>

          {/* Role-based Workflow Actions */}
          <div className="flex flex-wrap gap-2">
            {isPrivileged && (issue.status === STATUS.REPORTED || issue.status === STATUS.UNDER_REVIEW) && issue.reviewStatus !== 'APPROVED' && (
              <>
                <button
                  onClick={handleApproveReview}
                  disabled={workflowLoading}
                  className="btn btn-primary text-sm"
                >
                  Approve
                </button>
                <button
                  onClick={() => openReasonAction('reject_review')}
                  disabled={workflowLoading}
                  className="btn btn-secondary text-sm text-red-600"
                >
                  Reject
                </button>
              </>
            )}

            {(isAssignedTech || isPrivileged) && issue.status === STATUS.ASSIGNED && (
              <>
                <button
                  onClick={handleAcceptAssignment}
                  disabled={workflowLoading}
                  className="btn btn-primary text-sm"
                >
                  Accept Assignment
                </button>
                <button
                  onClick={() => openReasonAction('reject_assignment')}
                  disabled={workflowLoading}
                  className="btn btn-secondary text-sm text-red-600"
                >
                  Reject Assignment
                </button>
              </>
            )}

            {(isAssignedTech || isPrivileged) &&
              (issue.status === STATUS.IN_PROGRESS || issue.status === STATUS.REOPENED) && (
                <button
                  onClick={() => setShowResolveModal(true)}
                  disabled={workflowLoading}
                  className="btn btn-primary text-sm"
                >
                  Submit Resolution
                </button>
              )}

            {(isReporter || isPrivileged) && issue.status === STATUS.RESOLVED && (
              <>
                <button
                  onClick={() => setShowConfirmModal(true)}
                  disabled={workflowLoading}
                  className="btn btn-primary text-sm"
                >
                  Confirm & Close
                </button>
                <button
                  onClick={() => openReasonAction('reopen')}
                  disabled={workflowLoading}
                  className="btn btn-secondary text-sm text-orange-600"
                >
                  Reopen Issue
                </button>
              </>
            )}

            {(isReporter || isPrivileged) && issue.status === STATUS.CLOSED && (
              <button
                onClick={() => openReasonAction('reopen')}
                disabled={workflowLoading}
                className="btn btn-secondary text-sm text-orange-600"
              >
                Reopen Issue
              </button>
            )}
          </div>
        </div>

        {/* Meta Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t">
          <div>
            <p className="text-sm text-gray-500">Reported By</p>
            <p className="font-medium text-gray-900">{reporterName}</p>
            {issue.reportedBy?.email && (
              <p className="text-sm text-gray-500">{issue.reportedBy.email}</p>
            )}
          </div>

          <div>
            <p className="text-sm text-gray-500">Category</p>
            <p className="font-medium text-gray-900">{categoryName || 'N/A'}</p>
            {issue.category?.description && (
              <p className="text-sm text-gray-500">{issue.category.description}</p>
            )}
          </div>

          <div>
            <p className="text-sm text-gray-500">Location</p>
            <p className="font-medium text-gray-900">{issue.location?.building}</p>
            <p className="text-sm text-gray-500">
              Floor {issue.location?.floor}, {issue.location?.room}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-500">Assigned To</p>
            {assigneeName ? (
              <>
                <p className="font-medium text-gray-900">{assigneeName}</p>
                {issue.assignedTo?.email && (
                  <p className="text-sm text-gray-500">{issue.assignedTo.email}</p>
                )}
              </>
            ) : (
              <p className="text-gray-500">Not assigned yet</p>
            )}
          </div>
        </div>

        {/* Dates and SLA */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4 pt-4 border-t">
          <div>
            <p className="text-sm text-gray-500">Created</p>
            <p className="font-medium text-gray-900">{formatDate(issue.createdAt)}</p>
            <p className="text-sm text-gray-500">{formatRelativeTime(issue.createdAt)}</p>
          </div>

          {issue.updatedAt && issue.updatedAt !== issue.createdAt && (
            <div>
              <p className="text-sm text-gray-500">Last Updated</p>
              <p className="font-medium text-gray-900">{formatDate(issue.updatedAt)}</p>
              <p className="text-sm text-gray-500">{formatRelativeTime(issue.updatedAt)}</p>
            </div>
          )}

          {issue.slaDeadline && (
            <div>
              <p className="text-sm text-gray-500">SLA Deadline</p>
              <p className="font-medium text-gray-900">{formatDate(issue.slaDeadline)}</p>
              <p
                className={`text-sm font-medium ${
                  slaStatus.isBreached ? 'text-red-600' : 'text-green-600'
                }`}
              >
                {slaStatus.text}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-6">
          {[
            { id: 'details', label: 'Details' },
            { id: 'comments', label: `Comments (${comments.length})` },
            { id: 'history', label: `History (${history.length})` },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative pb-3 px-1 font-medium text-sm transition-colors ${
                  isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {isActive && (
                  <motion.span
                    layoutId="issue-details-tab-underline"
                    transition={TRANSITION.spring}
                    className="absolute left-0 right-0 -bottom-[1px] h-0.5 bg-blue-600 rounded-full"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'details' && (
        <div className="space-y-6">
          {issue.reviewStatus === 'REJECTED' && issue.rejectionReason && (
            <div className="card bg-red-50 border-red-200">
              <h3 className="text-base font-semibold text-red-900 mb-1">Complaint Rejected</h3>
              <p className="text-sm text-red-800">{issue.rejectionReason}</p>
            </div>
          )}

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Description</h3>
            <p className="text-gray-700 whitespace-pre-wrap mb-6">{issue.description}</p>

            {/* Attachments */}
            {issue.attachments && issue.attachments.length > 0 && (
              <div className="mt-6 pt-6 border-t">
                <h3 className="text-lg font-semibold mb-4">
                  Attachments ({issue.attachments.length})
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {issue.attachments.map((url, index) => (
                    <div
                      key={index}
                      className="relative group cursor-pointer rounded-lg overflow-hidden border border-gray-200 hover:border-blue-500 transition-colors"
                      onClick={() => openImageModal(url)}
                    >
                      <img
                        src={url}
                        alt={`Attachment ${index + 1}`}
                        className="w-full h-32 object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
                        <svg
                          className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7"
                          />
                        </svg>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {issue.resolution && (
            <div className="card border-green-200 bg-green-50/40">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-semibold text-gray-900">Resolution Details</h3>
                {issue.resolution.submittedAt && (
                  <span className="text-xs text-gray-500">
                    Submitted {formatRelativeTime(issue.resolution.submittedAt)}
                    {issue.resolution.resolvedByName ? ` by ${issue.resolution.resolvedByName}` : ''}
                  </span>
                )}
              </div>
              <p className="font-medium text-gray-900 mb-2">{issue.resolution.summary}</p>
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{issue.resolution.workDetails}</p>
              {issue.resolution.workPhotos && issue.resolution.workPhotos.length > 0 && (
                <div className="mt-4 pt-4 border-t border-green-200">
                  <p className="text-sm font-medium text-gray-800 mb-2">
                    Work Photos ({issue.resolution.workPhotos.length})
                  </p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {issue.resolution.workPhotos.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`Work photo ${idx + 1}`}
                        onClick={() => openImageModal(url)}
                        className="w-full h-28 object-cover rounded-lg border cursor-pointer hover:opacity-90"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {issue.feedback && (
            <div className="card border-blue-200 bg-blue-50/40">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Reporter Confirmation & Feedback</h3>
              {issue.feedback.rating && (
                <p className="text-sm font-medium text-amber-600 mb-1">
                  Rating: {'★'.repeat(issue.feedback.rating)}{'☆'.repeat(5 - issue.feedback.rating)} ({issue.feedback.rating}/5)
                </p>
              )}
              {issue.feedback.comment && (
                <p className="text-sm text-gray-700">{issue.feedback.comment}</p>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'comments' && (
        <div className="space-y-4">
          {/* Add Comment Form */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Add Comment</h3>
            <form onSubmit={handleAddComment} className="space-y-4">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                rows="4"
                className="input"
                placeholder="Write your comment here..."
                disabled={submittingComment}
              ></textarea>
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="btn btn-primary"
              >
                {submittingComment ? (
                  <span className="flex items-center">
                    <LoadingSpinner size="sm" />
                    <span className="ml-2">Posting...</span>
                  </span>
                ) : (
                  'Post Comment'
                )}
              </button>
            </form>
          </div>

          {/* Comments List */}
          {comments.length === 0 ? (
            <div className="card text-center py-8">
              <p className="text-gray-500">No comments yet. Be the first to comment!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {comments.map((comment, idx) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: DURATION.normal, delay: Math.min(idx * 0.04, 0.2), ease: EASE }}
                  className="card"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0">
                      <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                        {(comment.userName || comment.commentedBy?.name || 'U').charAt(0).toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          {comment.userName || comment.commentedBy?.name || 'User'}
                        </span>
                        {comment.userRole && (
                          <span className="badge badge-secondary">{comment.userRole}</span>
                        )}
                        <span className="text-sm text-gray-500">
                          {formatRelativeTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-gray-700 whitespace-pre-wrap">{comment.message}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="card">
          {history.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">No history available</p>
            </div>
          ) : (
            <div className="space-y-4">
              {history.map((entry, index) => (
                <motion.div
                  key={entry.id || index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: DURATION.normal, delay: Math.min(index * 0.04, 0.25), ease: EASE }}
                  className="flex gap-4"
                >
                  <div className="flex flex-col items-center">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <svg
                        className="w-4 h-4 text-blue-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                    {index < history.length - 1 && (
                      <div className="w-0.5 h-full bg-gray-200 mt-2"></div>
                    )}
                  </div>

                  <div className="flex-1 pb-6">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900">
                        {entry.changedByName}
                      </span>
                      <span className="text-sm text-gray-500">
                        {formatRelativeTime(entry.timestamp)}
                      </span>
                    </div>

                    <p className="text-gray-700 mb-1">
                      <span className="font-medium">{entry.action.replace(/_/g, ' ')}</span>
                      {entry.oldValue && entry.newValue && (
                        <>
                          {' from '}
                          <span className="badge badge-secondary">{entry.oldValue}</span>
                          {' to '}
                          <span className="badge badge-primary">{entry.newValue}</span>
                        </>
                      )}
                    </p>

                    {entry.comment && (
                      <p className="text-sm text-gray-600 mt-2 pl-4 border-l-2 border-gray-300">
                        {entry.comment}
                      </p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Image Modal */}
      <Modal
        isOpen={showImageModal}
        onClose={() => setShowImageModal(false)}
        title="Image Preview"
        size="lg"
      >
        {selectedImage && (
          <img
            src={selectedImage}
            alt="Preview"
            className="w-full h-auto rounded-lg"
          />
        )}
      </Modal>

      {/* Submit Resolution Modal */}
      <Modal
        isOpen={showResolveModal}
        onClose={() => setShowResolveModal(false)}
        title="Submit Issue Resolution"
      >
        <form onSubmit={handleSubmitResolution} className="space-y-4">
          <div>
            <label className="label">Resolution Summary *</label>
            <input
              type="text"
              value={resolutionForm.summary}
              onChange={(e) => setResolutionForm(prev => ({ ...prev, summary: e.target.value }))}
              placeholder="e.g., Replaced faulty thermostat and verified cooling"
              className="input"
              required
            />
          </div>

          <div>
            <label className="label">Work Details *</label>
            <textarea
              value={resolutionForm.workDetails}
              onChange={(e) => setResolutionForm(prev => ({ ...prev, workDetails: e.target.value }))}
              placeholder="Describe parts replaced, tests performed, and root cause..."
              className="input"
              rows="4"
              required
            />
          </div>

          <div>
            <label className="label">Work Photos (Optional, max {FILE_UPLOAD.MAX_FILES})</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleWorkFileSelect}
              className="input"
            />
            {workFiles.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {workFiles.map((f, idx) => (
                  <span key={idx} className="badge badge-info flex items-center gap-1">
                    {f.name}
                    <button
                      type="button"
                      onClick={() => setWorkFiles(prev => prev.filter((_, i) => i !== idx))}
                      className="text-red-600 font-bold ml-1"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowResolveModal(false)}
              className="btn btn-secondary"
              disabled={workflowLoading}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={workflowLoading}>
              {workflowLoading ? 'Submitting...' : 'Submit Resolution'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Resolution Modal */}
      <Modal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        title="Confirm Resolution & Close Issue"
      >
        <div className="space-y-4">
          <div>
            <label className="label">Satisfaction Rating</label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setConfirmForm(prev => ({ ...prev, rating: star }))}
                  className={`px-3 py-1.5 rounded-lg border text-sm font-medium ${
                    confirmForm.rating >= star
                      ? 'bg-amber-50 border-amber-400 text-amber-700'
                      : 'bg-white border-gray-300 text-gray-500'
                  }`}
                >
                  ★ {star}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Feedback (Optional)</label>
            <textarea
              value={confirmForm.comment}
              onChange={(e) => setConfirmForm(prev => ({ ...prev, comment: e.target.value }))}
              placeholder="Share feedback on the resolution..."
              className="input"
              rows="3"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowConfirmModal(false)}
              className="btn btn-secondary"
              disabled={workflowLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleConfirmResolution}
              className="btn btn-primary"
              disabled={workflowLoading}
            >
              {workflowLoading ? 'Closing...' : 'Confirm & Close'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Reason Modal (Reject Review / Reject Assignment / Reopen) */}
      <Modal
        isOpen={showReasonModal}
        onClose={() => setShowReasonModal(false)}
        title={
          reasonMode === 'reject_review'
            ? 'Reject Complaint'
            : reasonMode === 'reject_assignment'
            ? 'Reject Assignment'
            : 'Reopen Issue'
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label">Reason *</label>
            <textarea
              value={reasonText}
              onChange={(e) => setReasonText(e.target.value)}
              placeholder="Provide a clear reason..."
              className="input"
              rows="3"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setShowReasonModal(false)}
              className="btn btn-secondary"
              disabled={workflowLoading}
            >
              Cancel
            </button>
            <button
              onClick={handleReasonSubmit}
              className="btn btn-primary"
              disabled={workflowLoading}
            >
              {workflowLoading ? 'Submitting...' : 'Submit'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default IssueDetails;
