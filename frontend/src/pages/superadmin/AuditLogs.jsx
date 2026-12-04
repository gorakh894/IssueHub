import { useState, useEffect } from 'react';
import { getAuditLogs } from '../../services/auditLogService';
import { formatDate } from '../../utils/helpers';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { ShieldAlert, Search } from 'lucide-react';

const ENTITY_TYPES = [
  'ISSUE',
  'USER',
  'DEPARTMENT',
  'BUILDING',
  'CATEGORY',
  'SLA_POLICY',
  'SYSTEM_SETTING',
];

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    entityType: '',
    action: '',
    actorEmail: '',
    page: 0,
    size: 20,
  });
  const [pagination, setPagination] = useState({
    totalPages: 0,
    totalElements: 0,
    number: 0,
  });

  useEffect(() => {
    fetchLogs();
  }, [filters.entityType, filters.action, filters.page]);

  const fetchLogs = async (overrideActorEmail) => {
    setLoading(true);
    try {
      const params = {
        page: filters.page,
        size: filters.size,
      };
      if (filters.entityType) params.entityType = filters.entityType;
      if (filters.action) params.action = filters.action;
      const emailFilter = overrideActorEmail !== undefined ? overrideActorEmail : filters.actorEmail;
      if (emailFilter && emailFilter.trim()) params.actorEmail = emailFilter.trim();

      const res = await getAuditLogs(params);
      setLogs(res.data?.content || []);
      setPagination({
        totalPages: res.data?.totalPages || 0,
        totalElements: res.data?.totalElements || 0,
        number: res.data?.number || 0,
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      toast.error('Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, page: 0 }));
    fetchLogs(filters.actorEmail);
  };

  const clearFilters = () => {
    setFilters({ entityType: '', action: '', actorEmail: '', page: 0, size: 20 });
    fetchLogs('');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
            <ShieldAlert className="w-8 h-8 text-primary-600" />
            <span>Audit Logs</span>
          </h1>
          <p className="text-gray-600 mt-1">
            Security, workflow, and administrative event trail ({pagination.totalElements} events)
          </p>
        </div>
      </div>

      {/* Filters */}
      <form onSubmit={handleFilterSubmit} className="card">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="label">Entity Type</label>
            <select
              value={filters.entityType}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, entityType: e.target.value, page: 0 }))
              }
              className="input"
            >
              <option value="">All Entities</option>
              {ENTITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Action (exact)</label>
            <input
              type="text"
              value={filters.action}
              onChange={(e) => setFilters((prev) => ({ ...prev, action: e.target.value, page: 0 }))}
              placeholder="e.g. ISSUE_CREATED"
              className="input"
            />
          </div>

          <div>
            <label className="label">Actor Email</label>
            <input
              type="text"
              value={filters.actorEmail}
              onChange={(e) => setFilters((prev) => ({ ...prev, actorEmail: e.target.value }))}
              placeholder="Search actor email..."
              className="input"
            />
          </div>

          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex items-center gap-1">
              <Search className="w-4 h-4" />
              <span>Filter</span>
            </button>
            <button type="button" onClick={clearFilters} className="btn btn-secondary">
              Reset
            </button>
          </div>
        </div>
      </form>

      {/* Table */}
      <div className="card overflow-x-auto">
        {loading ? (
          <div className="flex justify-center py-12">
            <LoadingSpinner size="lg" />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-center text-gray-500 py-8">No audit log entries found</p>
        ) : (
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Timestamp</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Actor</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Action</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Entity</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                    {formatDate(entry.timestamp)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-gray-900">{entry.actorName || 'System'}</div>
                    <div className="text-xs text-gray-500">
                      {entry.actorEmail} · {entry.actorRole}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="px-2 py-1 text-xs font-semibold rounded bg-indigo-50 text-indigo-700">
                      {entry.action}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                    <div className="font-medium">{entry.entityType}</div>
                    <div className="text-xs font-mono text-gray-500">{entry.entityId}</div>
                  </td>
                  <td className="px-4 py-3 text-gray-700">{entry.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between pt-4 mt-4 border-t border-gray-200">
            <span className="text-sm text-gray-600">
              Page {pagination.number + 1} of {pagination.totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={pagination.number === 0}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                className="btn btn-secondary disabled:opacity-50"
              >
                Previous
              </button>
              <button
                disabled={pagination.number + 1 >= pagination.totalPages}
                onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                className="btn btn-secondary disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
