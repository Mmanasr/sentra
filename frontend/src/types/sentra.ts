export interface SystemStatusResponse {
  status: string;
  service: string;
  hostName: string;
  osName: string;
  uptimeSeconds: number;
  timestamp: string;
}

export interface SystemMetricsResponse {
  cpuUsagePercent: number;
  ramUsagePercent: number;
  totalMemoryMb: number;
  usedMemoryMb: number;
  availableMemoryMb: number;
  jvmHeapUsedMb: number;
  jvmHeapMaxMb: number;
  timestamp: string;
}

export interface SystemMetricsHistory {
  id: number;
  cpuUsage: number;
  ramUsage: number;
  totalMemoryMb: number;
  usedMemoryMb: number;
  availableMemoryMb: number;
  recordedAt: string;
}

export type AlertSeverity = 'WARNING' | 'CRITICAL';
export type AlertStatus = 'ACTIVE' | 'ACKNOWLEDGED' | 'RECOVERED';

export interface SystemAlert {
  id: number;
  resourceType: 'CPU' | 'RAM' | string;
  severity: AlertSeverity;
  status: AlertStatus;
  metricValue: number;
  thresholdValue: number;
  message: string;
  createdAt: string;
  acknowledgedAt: string | null;
  recoveredAt: string | null;
}

export interface SystemProcessInfo {
  pid: number;
  name: string;
  cpuPercent: number;
  memoryMb: number;
  threadCount: number;
}

export interface StorageVolumeInfo {
  name: string;
  mount: string;
  totalGb: number;
  freeGb: number;
  usableGb: number;
  usagePercent: number;
}

export interface NetworkInterfaceInfo {
  name: string;
  displayName: string;
  bytesRecv: number;
  bytesSent: number;
  rxBytesPerSec: number;
  txBytesPerSec: number;
}

export interface HostDiagnosticsResponse {
  hostName: string;
  topProcessesByCpu: SystemProcessInfo[];
  topProcessesByMemory: SystemProcessInfo[];
  storageVolumes: StorageVolumeInfo[];
  networkInterfaces: NetworkInterfaceInfo[];
  timestamp: string;
}