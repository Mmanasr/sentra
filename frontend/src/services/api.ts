import type {
  HostDiagnosticsResponse,
  SystemAlert,
  SystemMetricsHistory,
  SystemMetricsResponse,
  SystemStatusResponse,
} from '../types/sentra';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1';

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new Error(`API error ${res.status}: ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function fetchSystemStatus(): Promise<SystemStatusResponse> {
  return fetch(`${API_BASE}/system/status`).then((r) => parseJson<SystemStatusResponse>(r));
}

export function fetchCurrentMetrics(): Promise<SystemMetricsResponse> {
  return fetch(`${API_BASE}/system/metrics`).then((r) => parseJson<SystemMetricsResponse>(r));
}

export function fetchMetricsHistory(range: '1h' | '24h' = '1h'): Promise<SystemMetricsHistory[]> {
  return fetch(`${API_BASE}/system/metrics/history?range=${range}`).then((r) =>
    parseJson<SystemMetricsHistory[]>(r)
  );
}

export function fetchAlerts(): Promise<SystemAlert[]> {
  return fetch(`${API_BASE}/alerts`).then((r) => parseJson<SystemAlert[]>(r));
}

export function acknowledgeAlert(id: number): Promise<SystemAlert> {
  return fetch(`${API_BASE}/alerts/${id}/acknowledge`, {
    method: 'PATCH',
  }).then((r) => parseJson<SystemAlert>(r));
}
export function fetchHostDiagnostics(): Promise<HostDiagnosticsResponse> {
  return fetch(`${API_BASE}/system/diagnostics`).then((r) =>
    parseJson<HostDiagnosticsResponse>(r)
  );
}
