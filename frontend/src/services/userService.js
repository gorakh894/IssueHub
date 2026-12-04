import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * User Service
 * All API calls related to users
 */

/**
 * Get all users (Manager/Admin only)
 * @returns {Promise} API response
 */
export const getAllUsers = async () => {
  const response = await api.get(API_ENDPOINTS.USERS.BASE);
  return response.data;
};

/**
 * Get all technicians
 * @returns {Promise} API response
 */
export const getTechnicians = async () => {
  const response = await api.get(API_ENDPOINTS.USERS.TECHNICIANS);
  return response.data;
};

/**
 * Get user by ID
 * @param {string} id - User ID
 * @returns {Promise} API response
 */
export const getUserById = async (id) => {
  const response = await api.get(API_ENDPOINTS.USERS.BY_ID(id));
  return response.data;
};

/**
 * Update user profile
 * @param {string} id - User ID
 * @param {object} userData - Updated user data
 * @returns {Promise} API response
 */
export const updateUser = async (id, userData) => {
  const response = await api.put(API_ENDPOINTS.USERS.BY_ID(id), userData);
  return response.data;
};

/**
 * Upload profile image
 * Uses authenticated user from JWT token
 * @param {File} file - Image file
 * @returns {Promise} API response
 */
export const uploadProfileImage = async (file) => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post(
    API_ENDPOINTS.USERS.PROFILE_IMAGE,
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }
  );
  return response.data;
};

/**
 * Delete profile image
 * Uses authenticated user from JWT token
 * @returns {Promise} API response
 */
export const deleteProfileImage = async () => {
  const response = await api.delete(API_ENDPOINTS.USERS.PROFILE_IMAGE);
  return response.data;
};

export const toggleUserStatus = async (id) => {
  const response = await api.patch(API_ENDPOINTS.USERS.TOGGLE_STATUS(id));
  return response.data;
};

export const createUser = async (userData) => {
  const response = await api.post(API_ENDPOINTS.USERS.BASE, userData);
  return response.data;
};

export const updateUserRole = async (id, role) => {
  const response = await api.patch(API_ENDPOINTS.USERS.UPDATE_ROLE(id), { role });
  return response.data;
};

export const changePassword = async (currentPassword, newPassword) => {
  const response = await api.put(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, {
    currentPassword,
    newPassword
  });
  return response.data;
};

export default {
  getAllUsers,
  getTechnicians,
  getUserById,
  createUser,
  updateUser,
  updateUserRole,
  uploadProfileImage,
  deleteProfileImage,
  toggleUserStatus,
  changePassword
};
