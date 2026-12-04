import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bell,
  Cpu,
  Database,
  HardDrive,
  LayoutDashboard,
  Network,
  RefreshCw,
  Search,
  Server,
  ShieldAlert,
} from 'lucide-react';
import {
  acknowledgeAlert,
  fetchAlerts,
  fetchCurrentMetrics,
  fetchHostDiagnostics,
  fetchMetricsHistory,
  fetchSystemStatus,
} from './services/api';
import type {
  HostDiagnosticsResponse,
  SystemAlert,
  SystemMetricsHistory,
  SystemMetricsResponse,
  SystemStatusResponse,
} from './types/sentra';

type NavTab =
  | 'overview'
  | 'metrics'
  | 'processes'
  | 'storage'
  | 'network'
  | 'history'
  | 'alerts';

function SentraLogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="navSentraTop" x1="12" y1="8" x2="52" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#cbd5e1" />
        </linearGradient>
        <linearGradient id="navSentraBottom" x1="12" y1="34" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="55%" stopColor="#8b5cf6" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path
        d="M48 11H24.5L13 22.5L26 33.5L29.5 28.5L21.5 22L27.5 16.5H42.5L48 11Z"
        fill="url(#navSentraTop)"
      />
      <path
        d="M16 53H39.5L51 41.5L38 30.5L34.5 35.5L42.5 42L36.5 47.5H21.5L16 53Z"
        fill="url(#navSentraBottom)"
      />
    </svg>
  );
}

function formatUptime(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

function formatRate(bytesPerSec: number): string {
  if (bytesPerSec <= 0) return '0 B/s';
  if (bytesPerSec >= 1024 * 1024) return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
  if (bytesPerSec >= 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${bytesPerSec.toFixed(0)} B/s`;
}

function formatTotalBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

function getBarColor(percent: number, warnAt: number, critAt: number): string {
  if (percent >= critAt) return '#ef4444';
  if (percent >= warnAt) return '#f59e0b';
  return '#22c55e';
}

interface MetricTrendChartProps {
  title: string;
  subtitle: string;
  currentValue: number | undefined;
  warningThreshold: number;
  criticalThreshold: number;
  history: SystemMetricsHistory[];
  selector: (row: SystemMetricsHistory) => number;
  strokeColor: string;
  fillId: string;
}

function MetricTrendChart({
  title,
  subtitle,
  currentValue,
  warningThreshold,
  criticalThreshold,
  history,
  selector,
  strokeColor,
  fillId,
}: MetricTrendChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  const width = 480;
  const height = 155;
  const padL = 34;
  const padR = 10;
  const padY = 14;

  const { coords, linePath, areaPath, stats } = useMemo(() => {
    const points = history.map(selector);
    if (points.length === 0) {
      return { coords: [], linePath: '', areaPath: '', stats: null };
    }

    const usableW = width - padL - padR;
    const usableH = height - padY * 2;

    const computed = points.map((val, idx) => {
      const clamped = Math.max(0, Math.min(100, val));
      const x =
        points.length === 1
          ? padL + usableW / 2
          : padL + (idx / (points.length - 1)) * usableW;
      const y = padY + usableH - (clamped / 100) * usableH;
      return { x, y, val, recordedAt: history[idx].recordedAt };
    });

    const line = computed
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');

    const first = computed[0];
    const last = computed[computed.length - 1];
    const area = `${line} L ${last.x.toFixed(1)} ${(height - padY).toFixed(
      1
    )} L ${first.x.toFixed(1)} ${(height - padY).toFixed(1)} Z`;

    const sum = points.reduce((acc, v) => acc + v, 0);
    return {
      coords: computed,
      linePath: line,
      areaPath: area,
      stats: {
        avg: sum / points.length,
        peak: Math.max(...points),
        min: Math.min(...points),
      },
    };
  }, [history, selector]);

  const activePoint =
    hoverIndex !== null && coords[hoverIndex]
      ? coords[hoverIndex]
      : coords.length > 0
        ? coords[coords.length - 1]
        : null;

  const warnY = padY + (height - padY * 2) - (warningThreshold / 100) * (height - padY * 2);

  return (
    <div className="sentra-card">
      <div className="sentra-chart-header">
        <div>
          <div className="sentra-chart-title">{title}</div>
          <div className="sentra-kpi-sub">{subtitle}</div>
        </div>
        <div className="sentra-chart-big" style={{ color: strokeColor }}>
          {currentValue !== undefined ? `${currentValue.toFixed(1)}%` : '--'}
        </div>
      </div>

      {stats && (
        <div className="sentra-chart-meta">
          <span>
            Avg: <strong>{stats.avg.toFixed(1)}%</strong>
          </span>
          <span>
            Peak: <strong>{stats.peak.toFixed(1)}%</strong>
          </span>
          <span>
            Min: <strong>{stats.min.toFixed(1)}%</strong>
          </span>
          <span>
            Warn/Crit: <strong>{warningThreshold}% / {criticalThreshold}%</strong>
          </span>
        </div>
      )}

      {activePoint && (
        <div className="sentra-tooltip-bar">
          <span>
            {hoverIndex !== null ? 'Inspecting Sample' : 'Latest Sample'}:{' '}
            <strong style={{ color: '#f1f5f9' }}>
              {new Date(activePoint.recordedAt).toLocaleTimeString()}
            </strong>
          </span>
          <strong style={{ color: strokeColor }}>{activePoint.val.toFixed(2)}%</strong>
        </div>
      )}

      {coords.length === 0 ? (
        <div
          style={{
            height,
            display: 'grid',
            placeItems: 'center',
            color: 'var(--text-muted)',
            fontSize: 13,
          }}
        >
          Waiting for 30s collector samples...
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: 'auto', display: 'block', cursor: 'crosshair' }}
          onMouseLeave={() => setHoverIndex(null)}
        >
          <defs>
            <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 50, 100].map((tick) => {
            const y = padY + (height - padY * 2) - (tick / 100) * (height - padY * 2);
            return (
              <g key={tick}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="#1d2a44"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text x={4} y={y + 4} fill="#64748b" fontSize="10">
                  {tick}%
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={warnY}
            x2={width - padR}
            y2={warnY}
            stroke="rgba(245, 158, 11, 0.45)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />

          {areaPath && <path d={areaPath} fill={`url(#${fillId})`} />}
          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {activePoint && (
            <>
              <line
                x1={activePoint.x}
                y1={padY}
                x2={activePoint.x}
                y2={height - padY}
                stroke="rgba(148, 163, 184, 0.35)"
                strokeWidth="1"
              />
              <circle
                cx={activePoint.x}
                cy={activePoint.y}
                r="4.5"
                fill={strokeColor}
                stroke="#070b14"
                strokeWidth="1.5"
              />
            </>
          )}

          {coords.map((pt, idx) => {
            const colW = (width - padL - padR) / Math.max(1, coords.length);
            return (
              <rect
                key={pt.recordedAt + idx}
                x={pt.x - colW / 2}
                y={padY}
                width={colW}
                height={height - padY * 2}
                fill="transparent"
                onMouseEnter={() => setHoverIndex(idx)}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

const PAGE_HEADERS: Record<NavTab, { title: string; subtitle: string }> = {
  overview: {
    title: 'Infrastructure Overview',
    subtitle: 'Unified host telemetry, processes, storage, network, and active alerts',
  },
  metrics: {
    title: 'Live Metrics',
    subtitle: 'Real-time CPU, physical RAM, JVM heap, and historical trend curves',
  },
  processes: {
    title: 'Process Explorer',
    subtitle: 'OS-level process inspection by RSS memory footprint, CPU load, and threads',
  },
  storage: {
    title: 'Storage',
    subtitle: 'Mounted filesystem volumes, free capacity, and disk utilization',
  },
  network: {
    title: 'Network',
    subtitle: 'Active network interfaces, live Rx/Tx throughput rates, and cumulative traffic',
  },
  history: {
    title: 'Metrics History',
    subtitle: 'Time-series telemetry snapshots persisted to PostgreSQL every 30 seconds',
  },
  alerts: {
    title: 'Alerts & Incidents',
    subtitle: 'Threshold-triggered incidents, acknowledgement workflow, and recovery state',
  },
};

export function App() {
  const [activeNav, setActiveNav] = useState<NavTab>('overview');
  const [status, setStatus] = useState<SystemStatusResponse | null>(null);
  const [metrics, setMetrics] = useState<SystemMetricsResponse | null>(null);
  const [diagnostics, setDiagnostics] = useState<HostDiagnosticsResponse | null>(null);
  const [history, setHistory] = useState<SystemMetricsHistory[]>([]);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [range, setRange] = useState<'1h' | '24h'>('1h');
  const [processSort, setProcessSort] = useState<'MEMORY' | 'CPU'>('MEMORY');
  const [processSearch, setProcessSearch] = useState('');
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'UNRESOLVED' | 'ACKNOWLEDGED' | 'RECOVERED'>('ALL');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyAlertId, setBusyAlertId] = useState<number | null>(null);

  const loadDashboard = useCallback(async (selectedRange: '1h' | '24h') => {
    try {
      setLoading(true);
      const [statusData, metricsData, historyData, alertsData, diagData] = await Promise.all([
        fetchSystemStatus(),
        fetchCurrentMetrics(),
        fetchMetricsHistory(selectedRange),
        fetchAlerts(),
        fetchHostDiagnostics(),
      ]);

      setStatus(statusData);
      setMetrics(metricsData);
      setHistory(historyData);
      setAlerts(alertsData);
      setDiagnostics(diagData);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Sentra backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(range);
    const interval = window.setInterval(() => {
      void loadDashboard(range);
    }, 15000);
    return () => window.clearInterval(interval);
  }, [loadDashboard, range]);

  async function handleAcknowledge(id: number) {
    try {
      setBusyAlertId(id);
      const updated = await acknowledgeAlert(id);
      setAlerts((prev) => prev.map((a) => (a.id === id ? updated : a)));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to acknowledge alert');
    } finally {
      setBusyAlertId(null);
    }
  }

  const unackedCount = alerts.filter((a) => a.status === 'ACTIVE').length;
  const unresolvedCount = alerts.filter((a) => a.status !== 'RECOVERED').length;
  const ackedCount = alerts.filter((a) => a.status === 'ACKNOWLEDGED').length;
  const recoveredCount = alerts.filter((a) => a.status === 'RECOVERED').length;

  const primaryVolume = diagnostics?.storageVolumes[0];

  const visibleProcesses = useMemo(() => {
    const list =
      processSort === 'MEMORY'
        ? diagnostics?.topProcessesByMemory ?? []
        : diagnostics?.topProcessesByCpu ?? [];
    const q = processSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) => p.name.toLowerCase().includes(q) || String(p.pid).includes(q)
    );
  }, [diagnostics, processSort, processSearch]);

  const filteredAlerts = alerts.filter((item) => {
    if (alertFilter === 'UNRESOLVED') return item.status !== 'RECOVERED';
    if (alertFilter === 'ACKNOWLEDGED') return item.status === 'ACKNOWLEDGED';
    if (alertFilter === 'RECOVERED') return item.status === 'RECOVERED';
    return true;
  });

  const displayedHistory =
    activeNav === 'history' ? [...history].reverse() : [...history].slice(-8).reverse();

  const showCharts = activeNav === 'overview' || activeNav === 'metrics';
  const showProcesses = activeNav === 'overview' || activeNav === 'processes';
  const showStorage = activeNav === 'overview' || activeNav === 'storage';
  const showNetwork = activeNav === 'overview' || activeNav === 'network';
  const showAlerts = activeNav === 'overview' || activeNav === 'alerts';
  const showHistory = activeNav === 'overview' || activeNav === 'history';

  const currentHeader = PAGE_HEADERS[activeNav];

  return (
    <div className="sentra-shell">
      {/* Left Sidebar */}
      <aside className="sentra-sidebar">
        <div>
          <div className="sentra-brand">
            <div className="sentra-brand-logo-wrap">
              <SentraLogoMark size={24} />
            </div>
            <div>
              <div className="sentra-brand-title">SENTRA</div>
              <div className="sentra-brand-sub">Centralized Monitoring &amp; Intelligence</div>
            </div>
          </div>

          <nav className="sentra-nav">
            <div className="sentra-nav-group">Workspace</div>
            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'overview' ? 'active' : ''}`}
              onClick={() => setActiveNav('overview')}
            >
              <span className="sentra-nav-left">
                <LayoutDashboard size={15} />
                Infrastructure Overview
              </span>
            </button>

            <div className="sentra-nav-group">Observability</div>
            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'metrics' ? 'active' : ''}`}
              onClick={() => setActiveNav('metrics')}
            >
              <span className="sentra-nav-left">
                <Activity size={15} />
                Live Metrics
              </span>
            </button>

            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'processes' ? 'active' : ''}`}
              onClick={() => setActiveNav('processes')}
            >
              <span className="sentra-nav-left">
                <Cpu size={15} />
                Process Explorer
              </span>
            </button>

            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'storage' ? 'active' : ''}`}
              onClick={() => setActiveNav('storage')}
            >
              <span className="sentra-nav-left">
                <HardDrive size={15} />
                Storage
              </span>
            </button>

            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'network' ? 'active' : ''}`}
              onClick={() => setActiveNav('network')}
            >
              <span className="sentra-nav-left">
                <Network size={15} />
                Network
              </span>
            </button>

            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'history' ? 'active' : ''}`}
              onClick={() => setActiveNav('history')}
            >
              <span className="sentra-nav-left">
                <Database size={15} />
                Metrics History
              </span>
            </button>

            <div className="sentra-nav-group">Intelligence</div>
            <button
              type="button"
              className={`sentra-nav-btn ${activeNav === 'alerts' ? 'active' : ''}`}
              onClick={() => setActiveNav('alerts')}
            >
              <span className="sentra-nav-left">
                <Bell size={15} />
                Alerts &amp; Incidents
              </span>
              {unresolvedCount > 0 && (
                <span className="sentra-badge-count">{unresolvedCount}</span>
              )}
            </button>
          </nav>
        </div>

        <div className="sentra-sidebar-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="sentra-live-dot" />
            <span>
              Node: <strong>{status?.hostName ?? 'Connecting...'}</strong>
            </span>
          </div>
          <div>OSHI Diagnostics: Live</div>
          <div>Collector: 30s PostgreSQL Sink</div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="sentra-main">
        <header className="sentra-topbar">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1>{currentHeader.title}</h1>
              <span className="sentra-status-chip">
                <span className="sentra-live-dot" />
                {status?.status === 'UP' ? 'Telemetry Live' : 'Connecting'}
              </span>
            </div>
            <p>
              {status
                ? `${status.hostName} • ${status.osName} • Uptime ${formatUptime(status.uptimeSeconds)}`
                : currentHeader.subtitle}
            </p>
          </div>

          <div className="sentra-controls">
            <button
              type="button"
              className={`sentra-btn ${range === '1h' ? 'active-range' : ''}`}
              onClick={() => setRange('1h')}
            >
              Last 1h
            </button>
            <button
              type="button"
              className={`sentra-btn ${range === '24h' ? 'active-range' : ''}`}
              onClick={() => setRange('24h')}
            >
              Last 24h
            </button>
            <button
              type="button"
              className="sentra-btn"
              disabled={loading}
              onClick={() => void loadDashboard(range)}
            >
              <RefreshCw size={14} />
              {loading ? 'Syncing...' : 'Refresh'}
            </button>
          </div>
        </header>

        {error && (
          <div className="sentra-error">
            <strong>Connection Issue:</strong> {error} (Ensure Spring Boot backend is running on port
            8080)
          </div>
        )}

        {/* Top KPI Strip */}
        <section className="sentra-kpi-grid">
          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>Host Health</span>
              <Server size={16} color="#22c55e" />
            </div>
            <div className="sentra-kpi-val" style={{ color: '#4ade80' }}>
              {status?.status ?? '--'}
            </div>
            <div className="sentra-kpi-sub">
              {status ? `Uptime: ${formatUptime(status.uptimeSeconds)}` : 'sentra-backend'}
            </div>
          </div>

          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>CPU Load</span>
              <Cpu size={16} color="#22d3ee" />
            </div>
            <div className="sentra-kpi-val">
              {metrics ? `${metrics.cpuUsagePercent.toFixed(1)}%` : '--'}
            </div>
            <div className="sentra-progress-track">
              <div
                className="sentra-progress-fill"
                style={{
                  width: `${Math.min(100, metrics?.cpuUsagePercent ?? 0)}%`,
                  backgroundColor: getBarColor(metrics?.cpuUsagePercent ?? 0, 70, 90),
                }}
              />
            </div>
          </div>

          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>Memory Allocation</span>
              <HardDrive size={16} color="#a855f7" />
            </div>
            <div className="sentra-kpi-val">
              {metrics ? `${metrics.ramUsagePercent.toFixed(1)}%` : '--'}
            </div>
            <div className="sentra-progress-track">
              <div
                className="sentra-progress-fill"
                style={{
                  width: `${Math.min(100, metrics?.ramUsagePercent ?? 0)}%`,
                  backgroundColor: getBarColor(metrics?.ramUsagePercent ?? 0, 75, 90),
                }}
              />
            </div>
            <div className="sentra-kpi-sub" style={{ marginTop: 6 }}>
              {metrics
                ? `${Math.round(metrics.availableMemoryMb)} MB free / ${Math.round(metrics.totalMemoryMb)} MB`
                : ''}
            </div>
          </div>

          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>Primary Storage ({primaryVolume?.mount ?? 'Disk'})</span>
              <HardDrive size={16} color="#38bdf8" />
            </div>
            <div className="sentra-kpi-val">
              {primaryVolume ? `${primaryVolume.usagePercent.toFixed(1)}%` : '--'}
            </div>
            <div className="sentra-kpi-sub">
              {primaryVolume
                ? `${primaryVolume.freeGb.toFixed(1)} GB free of ${primaryVolume.totalGb.toFixed(1)} GB`
                : 'Loading volumes...'}
            </div>
          </div>

          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>Unresolved Alerts</span>
              <ShieldAlert size={16} color="#f87171" />
            </div>
            <div className="sentra-kpi-val" style={{ color: unresolvedCount > 0 ? '#f87171' : '#4ade80' }}>
              {unresolvedCount}
            </div>
            <div className="sentra-kpi-sub">
              {unackedCount} Active • {ackedCount} Acked
            </div>
          </div>

          <div className="sentra-card">
            <div className="sentra-kpi-top">
              <span>JVM Heap</span>
              <AlertTriangle size={16} color="#fbbf24" />
            </div>
            <div className="sentra-kpi-val">
              {metrics ? `${metrics.jvmHeapUsedMb.toFixed(0)} MB` : '--'}
            </div>
            <div className="sentra-kpi-sub">
              {metrics ? `Max: ${Math.round(metrics.jvmHeapMaxMb)} MB` : ''}
            </div>
          </div>
        </section>

        {/* CPU & Memory Trend Charts */}
        {showCharts && (
          <section className="sentra-charts-grid">
            <MetricTrendChart
              title="CPU Utilization"
              subtitle={`Host processor telemetry (${history.length} samples in ${range})`}
              currentValue={metrics?.cpuUsagePercent}
              warningThreshold={70}
              criticalThreshold={90}
              history={history}
              selector={(row) => row.cpuUsage}
              strokeColor="#22d3ee"
              fillId="cpuFill"
            />

            <MetricTrendChart
              title="Memory Utilization"
              subtitle={
                metrics
                  ? `${Math.round(metrics.usedMemoryMb)} / ${Math.round(metrics.totalMemoryMb)} MB allocated`
                  : `Physical RAM telemetry (${range})`
              }
              currentValue={metrics?.ramUsagePercent}
              warningThreshold={75}
              criticalThreshold={90}
              history={history}
              selector={(row) => row.ramUsage}
              strokeColor="#a855f7"
              fillId="ramFill"
            />
          </section>
        )}

        {/* Process Explorer */}
        {showProcesses && (
          <section className="sentra-card" style={{ marginBottom: 18 }}>
            <div className="sentra-section-title">
              <span>Process Explorer (Top Resource Consumers)</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <Search size={13} style={{ position: 'absolute', left: 9, color: '#64748b' }} />
                  <input
                    type="text"
                    value={processSearch}
                    onChange={(e) => setProcessSearch(e.target.value)}
                    placeholder="Filter process or PID..."
                    style={{
                      padding: '5px 10px 5px 28px',
                      borderRadius: 7,
                      border: '1px solid var(--border-subtle)',
                      backgroundColor: '#090e1a',
                      color: '#f1f5f9',
                      fontSize: 12,
                      width: 180,
                    }}
                  />
                </div>
                <button
                  type="button"
                  className={`sentra-btn ${processSort === 'MEMORY' ? 'active-range' : ''}`}
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setProcessSort('MEMORY')}
                >
                  By Memory (MB)
                </button>
                <button
                  type="button"
                  className={`sentra-btn ${processSort === 'CPU' ? 'active-range' : ''}`}
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setProcessSort('CPU')}
                >
                  By CPU (%)
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table className="sentra-table">
                <thead>
                  <tr>
                    <th>PID</th>
                    <th>Process</th>
                    <th>Memory (RSS)</th>
                    <th>CPU %</th>
                    <th>Threads</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProcesses.map((proc) => (
                    <tr key={proc.pid}>
                      <td style={{ color: 'var(--text-muted)' }}>{proc.pid}</td>
                      <td style={{ fontWeight: 600 }}>{proc.name}</td>
                      <td style={{ color: '#c084fc', fontWeight: 600 }}>
                        {proc.memoryMb.toFixed(1)} MB
                      </td>
                      <td>{proc.cpuPercent.toFixed(2)}%</td>
                      <td>{proc.threadCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Storage & Network Row */}
        {(showStorage || showNetwork) && (
          <section className="sentra-charts-grid">
            {showStorage && (
              <div className="sentra-card">
                <h2 className="sentra-section-title">
                  <span>
                    <HardDrive size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Storage Volumes
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {diagnostics?.storageVolumes.length ?? 0} mounts
                  </span>
                </h2>

                <div style={{ display: 'grid', gap: 12 }}>
                  {(diagnostics?.storageVolumes ?? []).map((vol) => (
                    <div
                      key={`${vol.name}-${vol.mount}`}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        backgroundColor: 'rgba(15, 23, 42, 0.75)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <strong>{vol.mount}</strong>
                        <span style={{ color: getBarColor(vol.usagePercent, 75, 90), fontWeight: 700 }}>
                          {vol.usagePercent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="sentra-progress-track" style={{ marginTop: 6 }}>
                        <div
                          className="sentra-progress-fill"
                          style={{
                            width: `${Math.min(100, vol.usagePercent)}%`,
                            backgroundColor: getBarColor(vol.usagePercent, 75, 90),
                          }}
                        />
                      </div>
                      <div className="sentra-kpi-sub" style={{ marginTop: 6 }}>
                        {vol.freeGb.toFixed(1)} GB free of {vol.totalGb.toFixed(1)} GB ({vol.name})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {showNetwork && (
              <div className="sentra-card">
                <h2 className="sentra-section-title">
                  <span>
                    <Network size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    Network Interfaces
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {diagnostics?.networkInterfaces.length ?? 0} active
                  </span>
                </h2>

                <div style={{ display: 'grid', gap: 10 }}>
                  {(diagnostics?.networkInterfaces ?? []).map((nif) => (
                    <div
                      key={nif.name}
                      style={{
                        padding: 10,
                        borderRadius: 8,
                        backgroundColor: 'rgba(15, 23, 42, 0.75)',
                        border: '1px solid var(--border-subtle)',
                      }}
                    >
                      <div style={{ fontSize: 13, fontWeight: 600 }}>
                        {nif.displayName || nif.name}
                      </div>
                      <div className="sentra-kpi-sub" style={{ marginTop: 4 }}>
                        RX Rate: <strong style={{ color: '#22d3ee' }}>{formatRate(nif.rxBytesPerSec)}</strong> •
                        TX Rate: <strong style={{ color: '#a855f7' }}>{formatRate(nif.txBytesPerSec)}</strong>
                      </div>
                      <div className="sentra-kpi-sub">
                        Total In: {formatTotalBytes(nif.bytesRecv)} • Total Out: {formatTotalBytes(nif.bytesSent)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {/* Alerts & Recent History */}
        {(showAlerts || showHistory) && (
          <section
            className="sentra-bottom-grid"
            style={{
              marginTop: 18,
              gridTemplateColumns: showAlerts && showHistory ? undefined : '1fr',
            }}
          >
            {showAlerts && (
              <div
                className="sentra-card"
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
              >
                <div>
                  <h2 className="sentra-section-title">
                    <span>Alerts &amp; Threshold Events</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      {filteredAlerts.length} shown / {alerts.length} total
                    </span>
                  </h2>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
                    {(['ALL', 'UNRESOLVED', 'ACKNOWLEDGED', 'RECOVERED'] as const).map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        className={`sentra-btn ${alertFilter === tab ? 'active-range' : ''}`}
                        style={{ padding: '4px 10px', fontSize: 11 }}
                        onClick={() => setAlertFilter(tab)}
                      >
                        {tab.charAt(0) + tab.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>

                  {filteredAlerts.length === 0 ? (
                    <p className="sentra-kpi-sub">No alerts in this filter.</p>
                  ) : (
                    <div className="sentra-alert-list">
                      {filteredAlerts.map((alert) => (
                        <div key={alert.id} className="sentra-alert-item">
                          <div>
                            <div>
                              <span
                                className={`sentra-pill ${
                                  alert.severity === 'CRITICAL' ? 'pill-critical' : 'pill-warning'
                                }`}
                              >
                                {alert.severity}
                              </span>
                              <span
                                className={`sentra-pill ${
                                  alert.status === 'ACTIVE'
                                    ? 'pill-active'
                                    : alert.status === 'ACKNOWLEDGED'
                                      ? 'pill-ack'
                                      : 'pill-recovered'
                                }`}
                              >
                                {alert.status}
                              </span>
                              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                                #{alert.id} • {alert.resourceType}
                              </span>
                            </div>

                            <div style={{ fontSize: 13, fontWeight: 500, marginTop: 6 }}>
                              {alert.message}
                            </div>
                            <div className="sentra-kpi-sub">
                              Created: {new Date(alert.createdAt).toLocaleString()}
                              {alert.acknowledgedAt &&
                                ` • Acked: ${new Date(alert.acknowledgedAt).toLocaleTimeString()}`}
                              {alert.recoveredAt &&
                                ` • Recovered: ${new Date(alert.recoveredAt).toLocaleTimeString()}`}
                            </div>
                          </div>

                          {alert.status === 'ACTIVE' && (
                            <button
                              type="button"
                              className="sentra-btn ack-btn"
                              disabled={busyAlertId === alert.id}
                              onClick={() => void handleAcknowledge(alert.id)}
                            >
                              {busyAlertId === alert.id ? 'Acking...' : 'Acknowledge'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    marginTop: 14,
                    paddingTop: 10,
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 8,
                    fontSize: 11.5,
                    color: 'var(--text-muted)',
                  }}
                >
                  <span>
                    Active: <strong style={{ color: '#60a5fa' }}>{unackedCount}</strong> • Acked:{' '}
                    <strong style={{ color: '#c084fc' }}>{ackedCount}</strong> • Recovered:{' '}
                    <strong style={{ color: '#4ade80' }}>{recoveredCount}</strong>
                  </span>
                  <span>
                    Unresolved: <strong style={{ color: '#f87171' }}>{unresolvedCount}</strong>
                  </span>
                </div>
              </div>
            )}

            {showHistory && (
              <div className="sentra-card">
                <h2 className="sentra-section-title">
                  <span>Metrics History ({range})</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {history.length} pts
                  </span>
                </h2>

                <table className="sentra-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>CPU</th>
                      <th>RAM</th>
                      <th>Memory</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedHistory.map((row) => (
                      <tr key={row.id}>
                        <td>{new Date(row.recordedAt).toLocaleTimeString()}</td>
                        <td>{row.cpuUsage.toFixed(1)}%</td>
                        <td>{row.ramUsage.toFixed(1)}%</td>
                        <td>
                          {Math.round(row.usedMemoryMb)} / {Math.round(row.totalMemoryMb)} MB
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default App;