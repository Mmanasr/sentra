package com.sentra.metrics;

import java.time.Instant;
import java.util.List;

public record HostDiagnosticsResponse(
        String hostName,
        List<SystemProcessInfo> topProcessesByCpu,
        List<SystemProcessInfo> topProcessesByMemory,
        List<StorageVolumeInfo> storageVolumes,
        List<NetworkInterfaceInfo> networkInterfaces,
        Instant timestamp
) {}