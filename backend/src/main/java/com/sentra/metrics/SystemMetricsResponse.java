package com.sentra.metrics;

import java.time.Instant;

public record SystemMetricsResponse(
        double cpuUsagePercent,
        double ramUsagePercent,
        double totalMemoryMb,
        double usedMemoryMb,
        double availableMemoryMb,
        double jvmHeapUsedMb,
        double jvmHeapMaxMb,
        Instant timestamp
) {
}
