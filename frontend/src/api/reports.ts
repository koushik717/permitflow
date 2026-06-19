// PermitFlow — Reports API

import { apiGet } from './client';
import type { ReportSummary, RecentActivityItem } from '../types';

const BASE = '/api/reports';

export async function getReportSummary(): Promise<ReportSummary> {
  return apiGet<ReportSummary>(`${BASE}/summary`);
}

export async function getRecentActivity(
  limit: number = 20
): Promise<RecentActivityItem[]> {
  return apiGet<RecentActivityItem[]>(`${BASE}/recent-activity`, { limit });
}

export async function getPermitsByStatus(): Promise<Record<string, number>> {
  return apiGet<Record<string, number>>(`${BASE}/by-status`);
}

export async function getPermitsByType(): Promise<Record<string, number>> {
  return apiGet<Record<string, number>>(`${BASE}/by-type`);
}

export async function triggerRefresh(): Promise<{ message: string }> {
  return apiGet<{ message: string }>(`${BASE}/refresh`);
}
