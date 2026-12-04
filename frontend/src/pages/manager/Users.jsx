import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { getAllUsers, toggleUserStatus, createUser, updateUserRole } from '../../services/userService';
import { getAllDepartments } from '../../services/departmentService';
import { ROLE } from '../../utils/constants';
import { formatRelativeTime } from '../../utils/helpers';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import AnimatedCard from '../../components/animations/AnimatedCard';
import AnimatedCounter from '../../components/animations/AnimatedCounter';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const Users = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    role: ROLE.STUDENT,
    departmentId: '',
    employeeId: ''
  });

  useEffect(() => {
    fetchUsers();
    getAllDepartments(true)
      .then((res) => setDepartments(res.data || []))
      .catch(() => {});
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await getAllUsers();
      setUsers(response.data || []);
    } catch (error) {
      console.error('Error fetching users:', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const viewUserDetails = (user) => {
    setSelectedUser(user);
    setShowDetailsModal(true);
  };

  const handleToggleUserStatus = async (targetUser) => {
    setTogglingId(targetUser.id);
    try {
      const response = await toggleUserStatus(targetUser.id);
      const updatedUser = response.data;
      setUsers(prev => prev.map(u => (u.id === targetUser.id ? updatedUser : u)));
      if (selectedUser?.id === targetUser.id) {
        setSelectedUser(updatedUser);
      }
      toast.success(response.message || 'User status updated');
    } catch (error) {
      console.error('Error toggling user status:', error);
      toast.error(error.response?.data?.message || 'Failed to update user status');
    } finally {
      setTogglingId(null);
    }
  };

  const canManageAccounts =
    currentUser?.role === ROLE.ADMIN || currentUser?.role === ROLE.SUPER_ADMIN;

  const assignableRoles = currentUser?.role === ROLE.SUPER_ADMIN
    ? Object.values(ROLE)
    : [ROLE.STUDENT, ROLE.FACULTY, ROLE.EMPLOYEE, ROLE.TECHNICIAN, ROLE.DEPARTMENT_HEAD, ROLE.MANAGER];

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await createUser(newUser);
      setUsers(prev => [res.data, ...prev]);
      toast.success('User created successfully');
      setShowCreateModal(false);
      setNewUser({
        name: '',
        email: '',
        password: '',
        phone: '',
        role: ROLE.STUDENT,
        departmentId: '',
        employeeId: ''
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create user');
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (userId, nextRole) => {
    try {
      const res = await updateUserRole(userId, nextRole);
      const updated = res.data;
      setUsers(prev => prev.map(u => (u.id === userId ? updated : u)));
      setSelectedUser(updated);
      toast.success('Role updated');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update role');
    }
  };

  // Filter users based on search and role
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.employeeId && user.employeeId.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (user.department && user.department.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesRole = !roleFilter || user.role === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  // Get role badge styling
  const getRoleBadge = (role) => {
    const styles = {
      [ROLE.SUPER_ADMIN]: 'bg-rose-100 text-rose-800',
      [ROLE.ADMIN]: 'bg-red-100 text-red-800',
      [ROLE.DEPARTMENT_HEAD]: 'bg-indigo-100 text-indigo-800',
      [ROLE.MANAGER]: 'bg-purple-100 text-purple-800',
      [ROLE.TECHNICIAN]: 'bg-blue-100 text-blue-800',
      [ROLE.FACULTY]: 'bg-amber-100 text-amber-800',
      [ROLE.STUDENT]: 'bg-emerald-100 text-emerald-800',
      [ROLE.EMPLOYEE]: 'bg-green-100 text-green-800'
    };
    return styles[role] || 'bg-gray-100 text-gray-800';
  };

  // Calculate statistics
  const stats = {
    total: users.length,
    admins: users.filter(u => u.role === ROLE.ADMIN || u.role === ROLE.SUPER_ADMIN).length,
    managers: users.filter(u => u.role === ROLE.MANAGER || u.role === ROLE.DEPARTMENT_HEAD).length,
    technicians: users.filter(u => u.role === ROLE.TECHNICIAN).length,
    employees: users.filter(u => [ROLE.EMPLOYEE, ROLE.STUDENT, ROLE.FACULTY].includes(u.role)).length,
    active: users.filter(u => u.isActive !== false).length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600 mt-1">
            View and manage all system users
          </p>
        </div>
        {canManageAccounts && (
          <button onClick={() => setShowCreateModal(true)} className="btn btn-primary">
            + Create User
          </button>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <AnimatedCard index={0} hover className="card bg-gradient-to-br from-blue-50 to-blue-100 hover:shadow-md">
          <div className="text-2xl font-bold text-blue-900"><AnimatedCounter value={stats.total} /></div>
          <div className="text-sm text-blue-700">Total Users</div>
        </AnimatedCard>
        <AnimatedCard index={1} hover className="card bg-gradient-to-br from-red-50 to-red-100 hover:shadow-md">
          <div className="text-2xl font-bold text-red-900"><AnimatedCounter value={stats.admins} /></div>
          <div className="text-sm text-red-700">Admins</div>
        </AnimatedCard>
        <AnimatedCard index={2} hover className="card bg-gradient-to-br from-purple-50 to-purple-100 hover:shadow-md">
          <div className="text-2xl font-bold text-purple-900"><AnimatedCounter value={stats.managers} /></div>
          <div className="text-sm text-purple-700">Managers</div>
        </AnimatedCard>
        <AnimatedCard index={3} hover className="card bg-gradient-to-br from-blue-50 to-blue-100 hover:shadow-md">
          <div className="text-2xl font-bold text-blue-900"><AnimatedCounter value={stats.technicians} /></div>
          <div className="text-sm text-blue-700">Technicians</div>
        </AnimatedCard>
        <AnimatedCard index={4} hover className="card bg-gradient-to-br from-green-50 to-green-100 hover:shadow-md">
          <div className="text-2xl font-bold text-green-900"><AnimatedCounter value={stats.employees} /></div>
          <div className="text-sm text-green-700">Employees</div>
        </AnimatedCard>
        <AnimatedCard index={5} hover className="card bg-gradient-to-br from-gray-50 to-gray-100 hover:shadow-md">
          <div className="text-2xl font-bold text-gray-900"><AnimatedCounter value={stats.active} /></div>
          <div className="text-sm text-gray-700">Active</div>
        </AnimatedCard>
      </div>

      {/* Search and Filters */}
      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name, email, employee ID, or department..."
              className="input"
            />
          </div>
          <div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input"
            >
              <option value="">All Roles</option>
              <option value={ROLE.SUPER_ADMIN}>Super Admin</option>
              <option value={ROLE.ADMIN}>Admin</option>
              <option value={ROLE.DEPARTMENT_HEAD}>Department Head</option>
              <option value={ROLE.MANAGER}>Manager</option>
              <option value={ROLE.TECHNICIAN}>Technician</option>
              <option value={ROLE.FACULTY}>Faculty</option>
              <option value={ROLE.STUDENT}>Student</option>
              <option value={ROLE.EMPLOYEE}>Employee</option>
            </select>
          </div>
        </div>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner size="lg" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="card">
          <EmptyState
            type={searchTerm || roleFilter ? 'no-results' : 'no-data'}
            title="No users found"
            message={searchTerm || roleFilter ? 'Try adjusting your filters' : 'No users in the system'}
            actionLabel={null}
          />
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  User
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee ID
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Department
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Joined
                </th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        {user.profileImage ? (
                          <img
                            className="h-10 w-10 rounded-full object-cover"
                            src={user.profileImage}
                            alt={user.name}
                          />
                        ) : (
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{user.name}</div>
                        <div className="text-sm text-gray-500">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900 font-mono">
                      {user.employeeId || 'N/A'}
                    </div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadge(user.role)}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.department || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{user.phone || 'N/A'}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    {user.isActive !== false ? (
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Active
                      </span>
                    ) : (
                      <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                    {user.createdAt ? formatRelativeTime(user.createdAt) : 'N/A'}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <div className="inline-flex items-center gap-3">
                      {canManageAccounts && user.id !== currentUser?.id && (
                        <button
                          onClick={() => handleToggleUserStatus(user)}
                          disabled={togglingId === user.id}
                          className={`text-xs font-semibold px-2.5 py-1 rounded ${
                            user.isActive !== false
                              ? 'bg-red-50 text-red-700 hover:bg-red-100'
                              : 'bg-green-50 text-green-700 hover:bg-green-100'
                          } disabled:opacity-50`}
                        >
                          {togglingId === user.id
                            ? 'Updating...'
                            : user.isActive !== false
                            ? 'Deactivate'
                            : 'Activate'}
                        </button>
                      )}
                      <button
                        onClick={() => viewUserDetails(user)}
                        className="text-blue-600 hover:text-blue-900"
                        title="View details"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* User Details Modal */}
      <Modal
        isOpen={showDetailsModal}
        onClose={() => setShowDetailsModal(false)}
        title="User Details"
      >
        {selectedUser && (
          <div className="space-y-4">
            {/* Profile Section */}
            <div className="flex items-center gap-4 pb-4 border-b">
              <div className="h-20 w-20 flex-shrink-0">
                {selectedUser.profileImage ? (
                  <img
                    className="h-20 w-20 rounded-full object-cover"
                    src={selectedUser.profileImage}
                    alt={selectedUser.name}
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
                    {selectedUser.name.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h3 className="text-xl font-semibold text-gray-900">{selectedUser.name}</h3>
                <p className="text-sm text-gray-500">{selectedUser.email}</p>
                <div className="flex gap-2 mt-2">
                  <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getRoleBadge(selectedUser.role)}`}>
                    {selectedUser.role}
                  </span>
                  {selectedUser.isActive !== false ? (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                      Active
                    </span>
                  ) : (
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                      Inactive
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-gray-500 uppercase">Employee ID</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedUser.employeeId || 'N/A'}
                </p>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase">Department</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedUser.department || 'N/A'}
                </p>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase">Phone</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedUser.phone || 'N/A'}
                </p>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase">Role</label>
                {canManageAccounts && selectedUser.id !== currentUser?.id ? (
                  <select
                    value={selectedUser.role}
                    onChange={(e) => handleRoleChange(selectedUser.id, e.target.value)}
                    className="input mt-1 py-1.5 text-sm"
                  >
                    {assignableRoles.map(r => (
                      <option key={r} value={r}>{r.replace('_', ' ')}</option>
                    ))}
                  </select>
                ) : (
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {selectedUser.role}
                  </p>
                )}
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase">Joined</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedUser.createdAt 
                    ? new Date(selectedUser.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })
                    : 'N/A'}
                </p>
              </div>

              <div>
                <label className="text-xs text-gray-500 uppercase">Last Updated</label>
                <p className="text-sm font-medium text-gray-900 mt-1">
                  {selectedUser.updatedAt 
                    ? formatRelativeTime(selectedUser.updatedAt)
                    : 'N/A'}
                </p>
              </div>
            </div>

            {/* Account Status */}
            <div className="pt-4 border-t">
              <label className="text-xs text-gray-500 uppercase">Account Status</label>
              <div className="mt-2">
                {selectedUser.isActive !== false ? (
                  <div className="flex items-center gap-2 text-green-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium">Active Account</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-red-600">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-sm font-medium">Inactive Account</span>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Info */}
            {selectedUser.role === ROLE.TECHNICIAN && (
              <div className="bg-blue-50 border border-blue-200 rounded p-4">
                <div className="flex gap-2 text-blue-800">
                  <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium">Technician Role</p>
                    <p className="text-xs text-blue-700 mt-1">
                      This user can be assigned to resolve issues and update issue statuses.
                    </p>
                  </div>
                </div>
              </div>
            )}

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

      {/* Create User Modal */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Provision New User"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name *</label>
              <input
                type="text"
                value={newUser.name}
                onChange={(e) => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Email *</label>
              <input
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Password *</label>
              <input
                type="password"
                minLength={6}
                value={newUser.password}
                onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label">Phone</label>
              <input
                type="tel"
                value={newUser.phone}
                onChange={(e) => setNewUser(prev => ({ ...prev, phone: e.target.value }))}
                className="input"
              />
            </div>
            <div>
              <label className="label">Role *</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser(prev => ({ ...prev, role: e.target.value }))}
                className="input"
              >
                {assignableRoles.map(r => (
                  <option key={r} value={r}>{r.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Department</label>
              <select
                value={newUser.departmentId}
                onChange={(e) => setNewUser(prev => ({ ...prev, departmentId: e.target.value }))}
                className="input"
              >
                <option value="">-- Optional --</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="label">ID / Roll / Employee Number</label>
              <input
                type="text"
                value={newUser.employeeId}
                onChange={(e) => setNewUser(prev => ({ ...prev, employeeId: e.target.value }))}
                className="input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateModal(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={creating} className="btn btn-primary">
              {creating ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Users;
