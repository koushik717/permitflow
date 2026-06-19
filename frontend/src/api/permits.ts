// PermitFlow — Permits API

import { apiGet, apiPost, apiPut } from './client';
import type {
  PermitApplication,
  CreatePermitRequest,
  UpdatePermitStatusRequest,
  PaginatedResponse,
  PermitStatus,
} from '../types';

const BASE = '/api/permits';

// ─── Queries ──────────────────────────────────────────────────────

export interface GetPermitsParams {
  search?: string;
  status?: PermitStatus;
  permitType?: string;
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortDesc?: boolean;
}

export async function getPermits(
  params?: GetPermitsParams
): Promise<PaginatedResponse<PermitApplication>> {
  return apiGet<PaginatedResponse<PermitApplication>>(BASE, params as Record<string, string>);
}

export async function getPermit(id: string): Promise<PermitApplication> {
  return apiGet<PermitApplication>(`${BASE}/${id}`);
}

export async function searchPermits(
  query: string
): Promise<PermitApplication[]> {
  const result = await apiGet<PaginatedResponse<PermitApplication>>(BASE, {
    search: query,
    pageSize: 20,
  });
  return result.data ?? [];
}

// ─── Mutations ────────────────────────────────────────────────────

export async function createPermit(
  data: CreatePermitRequest
): Promise<PermitApplication> {
  return apiPost<PermitApplication>(BASE, data);
}

export async function updatePermitStatus(
  id: string,
  data: UpdatePermitStatusRequest
): Promise<PermitApplication> {
  return apiPut<PermitApplication>(`${BASE}/${id}/status`, data);
}

export async function assignReviewer(
  id: string,
  reviewerId: string
): Promise<PermitApplication> {
  return apiPut<PermitApplication>(`${BASE}/${id}/assign`, { reviewerId });
}

export async function addNote(
  id: string,
  note: string
): Promise<PermitApplication> {
  return apiPost<PermitApplication>(`${BASE}/${id}/notes`, { note });
}
