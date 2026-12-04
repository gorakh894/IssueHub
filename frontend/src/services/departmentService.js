import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const getAllDepartments = async (activeOnly = false) => {
  const response = await api.get(API_ENDPOINTS.DEPARTMENTS.BASE, {
    params: { activeOnly }
  });
  return response.data;
};

export const createDepartment = async (data) => {
  const response = await api.post(API_ENDPOINTS.DEPARTMENTS.BASE, data);
  return response.data;
};

export const updateDepartment = async (id, data) => {
  const response = await api.put(API_ENDPOINTS.DEPARTMENTS.BY_ID(id), data);
  return response.data;
};

export const toggleDepartmentStatus = async (id) => {
  const response = await api.patch(API_ENDPOINTS.DEPARTMENTS.TOGGLE_STATUS(id));
  return response.data;
};

export const deleteDepartment = async (id) => {
  const response = await api.delete(API_ENDPOINTS.DEPARTMENTS.BY_ID(id));
  return response.data;
};

export default {
  getAllDepartments,
  createDepartment,
  updateDepartment,
  toggleDepartmentStatus,
  deleteDepartment
};
