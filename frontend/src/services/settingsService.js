import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const getSystemSettings = async () => {
  const response = await api.get(API_ENDPOINTS.SETTINGS.BASE);
  return response.data;
};

export const updateSystemSettings = async (payload) => {
  const response = await api.put(API_ENDPOINTS.SETTINGS.BASE, payload);
  return response.data;
};

export const getPublicSettings = async () => {
  const response = await api.get(API_ENDPOINTS.PUBLIC.SETTINGS);
  return response.data;
};
