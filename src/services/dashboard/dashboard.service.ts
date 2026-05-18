import apiClient from '@services/api/api-client';
import { unwrapResponse } from '@services/api/response-normalizer';
import { DashboardOverview, DashboardOverviewParams } from './dashboard.types';

/**
 * Dashboard service for fetching overview metrics and statuses.
 * Note: Real dashboard APIs will be implemented when reporting service is ready.
 */
export const dashboardService = {
  /**
   * Fetches dashboard overview data through the API Gateway.
   * Scoped by branch and warehouse if provided.
   */
  getDashboardOverview: async (params: DashboardOverviewParams): Promise<DashboardOverview> => {
    // Note: Do not wire aggressively if endpoint is not ready.
    // For now, this returns a structure that can be easily replaced by a real call.
    try {
      const response = await apiClient.get<DashboardOverview>('/dashboard/overview', { params });
      return unwrapResponse<DashboardOverview>(response.data);
    } catch (error) {
      // Return mock-like structure or propagate error depending on UX needs
      // At this phase, we'll let the component handle the error placeholder
      throw error;
    }
  },
};
