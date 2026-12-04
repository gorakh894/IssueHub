import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  getAllBuildings,
  createBuilding,
  updateBuilding,
  toggleBuildingStatus,
  deleteBuilding
} from '../../services/buildingService';
import { getAllDepartments } from '../../services/departmentService';
import { ROLE } from '../../utils/constants';
import LoadingSpinner from '../../components/LoadingSpinner';
import Modal from '../../components/Modal';
import AnimatedCard from '../../components/animations/AnimatedCard';
import EmptyState from '../../components/EmptyState';
import toast from 'react-hot-toast';

const Buildings = () => {
  const { user: currentUser } = useAuth();
  const [buildings, setBuildings] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [formData, setFormData] = useState({ name: '', code: '', floors: 1, departmentId: '', description: '' });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [bldgRes, deptRes] = await Promise.all([
        getAllBuildings(),
        getAllDepartments().catch(() => ({ data: [] }))
      ]);
      setBuildings(bldgRes.data || []);
      setDepartments(deptRes.data || []);
    } catch (error) {
      toast.error('Failed to load buildings');
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingBuilding(null);
    setFormData({ name: '', code: '', floors: 1, departmentId: '', description: '' });
    setShowModal(true);
  };

  const openEdit = (b) => {
    setEditingBuilding(b);
    setFormData({
      name: b.name || '',
      code: b.code || '',
      floors: b.floors || 1,
      departmentId: b.departmentId || '',
      description: b.description || ''
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...formData, floors: Number(formData.floors) || 1 };
      if (editingBuilding) {
        await updateBuilding(editingBuilding.id, payload);
        toast.success('Building updated');
      } else {
        await createBuilding(payload);
        toast.success('Building created');
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save building');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      await toggleBuildingStatus(id);
      toast.success('Building status updated');
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this building?')) return;
    try {
      await deleteBuilding(id);
      toast.success('Building deleted');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete building');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Campus Buildings</h1>
          <p className="text-gray-600 mt-1">Manage campus buildings, floor counts, and primary departments</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">+ Add Building</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
      ) : buildings.length === 0 ? (
        <div className="card">
          <EmptyState
            type="no-data"
            title="No buildings yet"
            message="Add campus buildings and configure floors for issue reporting."
            actionLabel="Add Building"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {buildings.map((b, index) => (
            <AnimatedCard key={b.id} index={index} hover className="card space-y-3 hover:shadow-md">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{b.name}</h3>
                  <p className="text-xs text-gray-500">
                    {b.code ? `${b.code} • ` : ''}{b.floors || 1} floor(s)
                  </p>
                </div>
                <span className={`badge ${b.isActive ? 'badge-success' : 'badge-danger'}`}>
                  {b.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-sm text-gray-600">{b.description || 'No description'}</p>
              {b.departmentName && (
                <p className="text-xs text-gray-500">
                  Department: <span className="font-medium text-gray-800">{b.departmentName}</span>
                </p>
              )}
              <div className="flex gap-2 pt-3 border-t">
                <button onClick={() => openEdit(b)} className="btn btn-secondary text-xs flex-1">Edit</button>
                <button onClick={() => handleToggle(b.id)} className="btn btn-secondary text-xs flex-1">
                  {b.isActive ? 'Deactivate' : 'Activate'}
                </button>
                {(currentUser?.role === ROLE.ADMIN || currentUser?.role === ROLE.SUPER_ADMIN) && (
                  <button onClick={() => handleDelete(b.id)} className="btn btn-secondary text-xs text-red-600">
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
        title={editingBuilding ? 'Edit Building' : 'Create Building'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="label">Building Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              className="input"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Code</label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData(prev => ({ ...prev, code: e.target.value }))}
                placeholder="e.g., MAB"
                className="input"
              />
            </div>
            <div>
              <label className="label">Floors</label>
              <input
                type="number"
                min="1"
                value={formData.floors}
                onChange={(e) => setFormData(prev => ({ ...prev, floors: e.target.value }))}
                className="input"
              />
            </div>
          </div>
          <div>
            <label className="label">Primary Department</label>
            <select
              value={formData.departmentId}
              onChange={(e) => setFormData(prev => ({ ...prev, departmentId: e.target.value }))}
              className="input"
            >
              <option value="">-- General Campus --</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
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

export default Buildings;
