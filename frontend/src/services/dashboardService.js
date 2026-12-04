import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Dashboard Service
 * All API calls related to dashboard statistics
 */

/**
 * Get dashboard statistics for current user
 * Role-specific stats will be returned based on user's role
 * @returns {Promise} API response
 */
export const getDashboardStats = async () => {
  const response = await api.get(API_ENDPOINTS.DASHBOARD.STATS);
  return response.data;
};

/**
 * Get manager dashboard statistics
 * @returns {Promise} API response
 */
export const getManagerDashboard = async (days = 7) => {
  const response = await api.get(API_ENDPOINTS.DASHBOARD.MANAGER, {
    params: { days }
  });
  return response.data;
};

/**
 * Get technician dashboard statistics
 * @returns {Promise} API response
 */
export const getTechnicianDashboard = async () => {
  const response = await api.get(API_ENDPOINTS.DASHBOARD.TECHNICIAN);
  return response.data;
};

export const getDepartmentDashboard = async () => {
  const response = await api.get(API_ENDPOINTS.DASHBOARD.DEPARTMENT);
  return response.data;
};

export const getSuperAdminDashboard = async (days = 7) => {
  const response = await api.get(API_ENDPOINTS.DASHBOARD.SUPER_ADMIN, {
    params: { days }
  });
  return response.data;
};

export default {
  getDashboardStats,
  getManagerDashboard,
  getDepartmentDashboard,
  getSuperAdminDashboard,
  getTechnicianDashboard
};
