package com.sentra.metrics;

public record StorageVolumeInfo(
        String name,
        String mount,
        double totalGb,
        double freeGb,
        double usableGb,
        double usagePercent
) {}
