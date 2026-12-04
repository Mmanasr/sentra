package com.sentra.metrics;

import com.sun.management.OperatingSystemMXBean;
import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.lang.management.MemoryUsage;
import java.time.Instant;

@Service
public class SystemMetricsService {

    private static final double BYTES_IN_MB = 1024.0 * 1024.0;

    public SystemMetricsResponse getCurrentMetrics() {
        OperatingSystemMXBean osBean =
                (OperatingSystemMXBean) ManagementFactory.getOperatingSystemMXBean();

        // CPU load 0.0 to 1.0 ke beech aata hai; kabhi-kabhi startup par -1.0 aata hai
        double rawCpu = osBean.getCpuLoad();
        double cpuPercent = rawCpu < 0 ? 0.0 : round2(rawCpu * 100.0);

        // System RAM (bytes -> MB)
        long totalBytes = osBean.getTotalMemorySize();
        long freeBytes = osBean.getFreeMemorySize();
        long usedBytes = totalBytes - freeBytes;

        double totalMb = round2(totalBytes / BYTES_IN_MB);
        double availableMb = round2(freeBytes / BYTES_IN_MB);
        double usedMb = round2(usedBytes / BYTES_IN_MB);
        double ramPercent = totalBytes > 0 ? round2((usedBytes * 100.0) / totalBytes) : 0.0;

        // JVM Heap Memory (Sentra backend khud kitni RAM use kar raha hai)
        MemoryUsage heap = ManagementFactory.getMemoryMXBean().getHeapMemoryUsage();
        double jvmUsedMb = round2(heap.getUsed() / BYTES_IN_MB);
        double jvmMaxMb = round2(heap.getMax() / BYTES_IN_MB);

        return new SystemMetricsResponse(
                cpuPercent,
                ramPercent,
                totalMb,
                usedMb,
                availableMb,
                jvmUsedMb,
                jvmMaxMb,
                Instant.now()
        );
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
} 
