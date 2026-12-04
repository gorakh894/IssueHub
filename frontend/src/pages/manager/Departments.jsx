import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  toggleDepartmentStatus,
  deleteDepartment
} from '../../services/departmentService';
import { getAllUsers } from '../../services/userService';
import { ROLE } from '../../utils/constants';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import AnimatedCard from '../../components/animations/AnimatedCard';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const Departments = () => {
  const { user: currentUser } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [headCandidates, setHeadCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [formData, setFormData] = useState({ name: '', code: '', description: '', headUserId: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [deptRes, usersRes] = await Promise.all([
        getAllDepartments(),
        getAllUsers().catch(() => ({ data: [] }))
      ]);
      setDepartments(deptRes.data || []);
      const eligible = (usersRes.data || []).filter(u =>
        [ROLE.DEPARTMENT_HEAD, ROLE.MANAGER, ROLE.ADMIN, ROLE.SUPER_ADMIN].includes(u.role)
      );
      setHeadCandidates(eligible);
    } catch (error) {
      toast.error('Failed to load departments');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingDept(null);
    setFormData({ name: '', code: '', description: '', headUserId: '' });
    setShowModal(true);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    setFormData({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
      headUserId: dept.headUserId || ''
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDept) {
        await updateDepartment(editingDept.id, formData);
        toast.success('Department updated');
      } else {
        await createDepartment(formData);
        toast.success('Department created');
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save department');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleDepartmentStatus(id);
      toast.success('Department status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this department?')) return;
    try {
      await deleteDepartment(id);
      toast.success('Department deleted');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete department');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Campus Departments</h1>
          <p className="text-gray-600 mt-1">Manage academic and facility departments and assign department heads</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">+ Add Department</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : departments.length === 0 ? (
        <div className="card">
          <EmptyState
            type="no-data"
            title="No departments yet"
            message="Create campus departments and assign Department Heads."
            actionLabel="Add Department"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((dept, index) => (
            <AnimatedCard key={dept.id} index={index} hover className="card space-y-3 hover:shadow-md">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{dept.name}</h3>
                  {dept.code && <span className="text-xs font-mono text-gray-500">{dept.code}</span>}
                </div>
                <span className={`badge ${dept.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {dept.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-600">{dept.description || 'No description'}</p>
              <p className="text-xs text-gray-500">
                Department Head: <span className="font-medium text-gray-800">{dept.headName || 'Unassigned'}</span>
              </p>
              <div className="flex gap-2 pt-3 border-t">
                <button onClick={() => openEdit(dept)} className="btn btn-secondary text-xs flex-1">Edit</button>
                <button onClick={() => handleToggle(dept.id)} className="btn btn-secondary text-xs flex-1">
                  {dept.isActive ? 'Deactivate' : 'Activate'}
                </button>
                {(currentUser?.role === ROLE.ADMIN || currentUser?.role === ROLE.SUPER_ADMIN) && (
                  <button onClick={() => handleDelete(dept.id)} className="btn btn-secondary text-xs text-red-600">
                    Delete
                  </button>
                )}
              </div>
            </AnimatedCard>
          ))}
        </div>
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingDept ? 'Edit Department' : 'Create Department'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Department Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="input"
              required
            />
          </div>
          <div>
            <label className="label">Code</label>
            <input
              type="text"
              value={formData.code}
              onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
              placeholder="e.g., CSIT"
              className="input"
            />
          </div>
          <div>
            <label className="label">Department Head</label>
            <select
              value={formData.headUserId}
              onChange={(e) => setFormData(prev => ({ ...prev, headUserId: e.target.value }))}
              className="input"
            >
              <option value="">-- Unassigned --</option>
              {headCandidates.map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              className="input"
              rows="3"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setShowModal(false)} className="btn btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default Departments;
