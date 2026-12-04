import api from './api';
import { API_ENDPOINTS } from '../utils/constants';

/**
 * Public Service
 * API calls for public endpoints (no authentication required)
 */

/**
 * Get public statistics for landing page
 * @returns {Promise} Public statistics
 */
export const getPublicStats = async () => {
  try {
    const response = await api.get(API_ENDPOINTS.PUBLIC.STATS);
    return response.data;
  } catch (error) {
    console.error('Error fetching public stats:', error);
    // Return default values if API fails
    return {
      data: {
        issuesResolved: '10K+',
        activeUsers: '500+',
        avgResolutionTime: '24h',
        satisfactionRate: '98%'
      }
    };
  }
};

/**
 * Get public categories (active categories only)
 * @returns {Promise} Categories array
 */
export const getPublicCategories = async () => {
  try {
    const response = await api.get(API_ENDPOINTS.PUBLIC.CATEGORIES);
    return response.data;
  } catch (error) {
    console.error('Error fetching public categories:', error);
    // Return empty if API fails
    return { data: [] };
  }
};

export default {
  getPublicStats,
  getPublicCategories
};
