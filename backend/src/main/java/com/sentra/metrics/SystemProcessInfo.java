package com.sentra.metrics;

public record SystemProcessInfo(
        int pid,
        String name,
        double cpuPercent,
        double memoryMb,
        int threadCount
) {}
