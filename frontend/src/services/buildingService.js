import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const getAllBuildings = async (activeOnly = false) => {
  const response = await api.get(API_ENDPOINTS.BUILDINGS.BASE, {
    params: { activeOnly }
  });
  return response.data;
};

export const createBuilding = async (data) => {
  const response = await api.post(API_ENDPOINTS.BUILDINGS.BASE, data);
  return response.data;
};

export const updateBuilding = async (id, data) => {
  const response = await api.put(API_ENDPOINTS.BUILDINGS.BY_ID(id), data);
  return response.data;
};

export const toggleBuildingStatus = async (id) => {
  const response = await api.patch(API_ENDPOINTS.BUILDINGS.TOGGLE_STATUS(id));
  return response.data;
};

export const deleteBuilding = async (id) => {
  const response = await api.delete(API_ENDPOINTS.BUILDINGS.BY_ID(id));
  return response.data;
};

export default {
  getAllBuildings,
  createBuilding,
  updateBuilding,
  toggleBuildingStatus,
  deleteBuilding
};
