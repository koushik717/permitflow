// PermitFlow — Typed API Client

import type { ApiError } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

// ─── Custom Error Class ───────────────────────────────────────────

export class ApiException extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(error: ApiError) {
    super(error.message);
    this.name = 'ApiException';
    this.status = error.status;
    this.errors = error.errors;
  }
}

// ─── Response Handler ─────────────────────────────────────────────

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let errorBody: ApiError;
    try {
      const json = await response.json();
      errorBody = {
        message: json.message || json.title || `HTTP ${response.status}`,
        status: response.status,
        errors: json.errors,
      };
    } catch {
      errorBody = {
        message: response.statusText || `HTTP ${response.status}`,
        status: response.status,
      };
    }
    throw new ApiException(errorBody);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  try {
    return await response.json() as T;
  } catch {
    return undefined as T;
  }
}

// ─── Base Request Builder ─────────────────────────────────────────

function buildUrl(path: string, baseUrl: string = API_BASE): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${baseUrl}${normalized}`;
}

function commonHeaders(extra?: Record<string, string>): Headers {
  const headers = new Headers({
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...extra,
  });
  return headers;
}

// ─── HTTP Methods ─────────────────────────────────────────────────

export async function apiGet<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
  baseUrl?: string
): Promise<T> {
  let url = buildUrl(path, baseUrl);

  if (params) {
    const searchParams = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    }
    const qs = searchParams.toString();
    if (qs) url += `?${qs}`;
  }

  const response = await fetch(url, {
    method: 'GET',
    headers: commonHeaders(),
  });

  return handleResponse<T>(response);
}

export async function apiPost<T>(
  path: string,
  body?: unknown,
  baseUrl?: string
): Promise<T> {
  const url = buildUrl(path, baseUrl);

  const response = await fetch(url, {
    method: 'POST',
    headers: commonHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiPut<T>(
  path: string,
  body?: unknown,
  baseUrl?: string
): Promise<T> {
  const url = buildUrl(path, baseUrl);

  const response = await fetch(url, {
    method: 'PUT',
    headers: commonHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiPatch<T>(
  path: string,
  body?: unknown,
  baseUrl?: string
): Promise<T> {
  const url = buildUrl(path, baseUrl);

  const response = await fetch(url, {
    method: 'PATCH',
    headers: commonHeaders(),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  return handleResponse<T>(response);
}

export async function apiDelete<T = void>(
  path: string,
  baseUrl?: string
): Promise<T> {
  const url = buildUrl(path, baseUrl);

  const response = await fetch(url, {
    method: 'DELETE',
    headers: commonHeaders(),
  });

  return handleResponse<T>(response);
}
