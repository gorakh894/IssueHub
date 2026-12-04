import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

export const getAuditLogs = async (params = {}) => {
  const response = await api.get(API_ENDPOINTS.AUDIT_LOGS.BASE, { params });
  return response.data;
};
