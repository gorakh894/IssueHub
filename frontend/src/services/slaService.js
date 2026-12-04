import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const getSlaPolicies = async () => {
  const response = await api.get(API_ENDPOINTS.SLA_POLICIES.BASE);
  return response.data;
};

export const updateSlaPolicy = async (priority, payload) => {
  const response = await api.put(API_ENDPOINTS.SLA_POLICIES.BY_PRIORITY(priority), payload);
  return response.data;
};

export const runSlaMonitorNow = async () => {
  const response = await api.post(API_ENDPOINTS.SLA_POLICIES.CHECK_NOW);
  return response.data;
};
