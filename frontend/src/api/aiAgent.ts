// PermitFlow — AI Agent API

import { apiPost } from './client';
import type { ClassifyRequest, ClassifyResponse, IntakeRequest, IntakeResponse } from '../types';

const AI_BASE = import.meta.env.VITE_AI_BASE_URL || 'http://localhost:8000';

export async function classifyPermit(
  data: ClassifyRequest
): Promise<ClassifyResponse> {
  return apiPost<ClassifyResponse>('/ai/classify', data, AI_BASE);
}

export async function runIntake(
  data: IntakeRequest
): Promise<IntakeResponse> {
  return apiPost<IntakeResponse>('/ai/intake', data, AI_BASE);
}

export async function getAiHealth(): Promise<{ status: string; model: string }> {
  const res = await fetch(`${AI_BASE}/health`);
  return res.json();
}
