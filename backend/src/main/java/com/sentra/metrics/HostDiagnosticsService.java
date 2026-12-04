package com.sentra.metrics;

import org.springframework.stereotype.Service;
import oshi.SystemInfo;
import oshi.hardware.HardwareAbstractionLayer;
import oshi.hardware.NetworkIF;
import oshi.software.os.OSFileStore;
import oshi.software.os.OSProcess;
import oshi.software.os.OperatingSystem;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class HostDiagnosticsService {

    private static final double BYTES_PER_MB = 1024.0 * 1024.0;
    private static final double BYTES_PER_GB = 1024.0 * 1024.0 * 1024.0;

    private final SystemInfo systemInfo = new SystemInfo();
    private final HardwareAbstractionLayer hal = systemInfo.getHardware();
    private final OperatingSystem os = systemInfo.getOperatingSystem();

    // Network throughput (bytes/sec) nikalne ke liye pichla sample store karte hain
    private final Map<String, NetSample> previousNetSamples = new ConcurrentHashMap<>();

    private record NetSample(long bytesRecv, long bytesSent, Instant sampledAt) {}

    public HostDiagnosticsResponse getDiagnostics() {
        Instant now = Instant.now();
        int processorCount = Math.max(1, hal.getProcessor().getLogicalProcessorCount());
        long totalRamBytes = Math.max(1L, hal.getMemory().getTotal());

        // 1. Process Explorer (Top 10 by CPU & Top 10 by Memory)
        List<OSProcess> allProcesses = os.getProcesses(
                null,
                OperatingSystem.ProcessSorting.CPU_DESC,
                0
        );

        List<SystemProcessInfo> mappedProcesses = allProcesses.stream()
                .filter(p -> p.getProcessID() > 0)
                .map(p -> {
                    // OSHI processCpuLoadCumulative ko logical cores se divide karke overall % nikalte hain
                    double cpuPct = (p.getProcessCpuLoadCumulative() * 100.0) / processorCount;
                    double rssMb = p.getResidentSetSize() / BYTES_PER_MB;
                    return new SystemProcessInfo(
                            p.getProcessID(),
                            p.getName(),
                            round2(Math.max(0.0, cpuPct)),
                            round2(Math.max(0.0, rssMb)),
                            p.getThreadCount()
                    );
                })
                .toList();

        List<SystemProcessInfo> topByCpu = mappedProcesses.stream()
                .sorted(Comparator.comparingDouble(SystemProcessInfo::cpuPercent).reversed())
                .limit(10)
                .toList();

        List<SystemProcessInfo> topByMemory = mappedProcesses.stream()
                .sorted(Comparator.comparingDouble(SystemProcessInfo::memoryMb).reversed())
                .limit(10)
                .toList();

        // 2. Storage Monitoring (FileSystem partitions)
        List<OSFileStore> fileStores = os.getFileSystem().getFileStores(false);
        List<StorageVolumeInfo> volumes = fileStores.stream()
                .filter(fs -> fs.getTotalSpace() > 0)
                .map(fs -> {
                    long total = fs.getTotalSpace();
                    long usable = fs.getUsableSpace();
                    long free = fs.getFreeSpace();
                    long used = Math.max(0L, total - usable);
                    double usagePct = (used * 100.0) / total;

                    return new StorageVolumeInfo(
                            fs.getName(),
                            fs.getMount(),
                            round2(total / BYTES_PER_GB),
                            round2(free / BYTES_PER_GB),
                            round2(usable / BYTES_PER_GB),
                            round2(usagePct)
                    );
                })
                .toList();

        // 3. Network Monitoring (Active interfaces + Rx/Tx bytes/sec delta)
        List<NetworkIF> netIfs = hal.getNetworkIFs(false);
        List<NetworkInterfaceInfo> interfaces = new ArrayList<>();

        for (NetworkIF nif : netIfs) {
            nif.updateAttributes();
            long recv = nif.getBytesRecv();
            long sent = nif.getBytesSent();
            if (recv == 0 && sent == 0) {
                continue;
            }

            String key = nif.getName();
            NetSample prev = previousNetSamples.get(key);
            double rxRate = 0.0;
            double txRate = 0.0;

            if (prev != null) {
                long elapsedMs = Duration.between(prev.sampledAt(), now).toMillis();
                if (elapsedMs > 0) {
                    double seconds = elapsedMs / 1000.0;
                    rxRate = Math.max(0.0, (recv - prev.bytesRecv()) / seconds);
                    txRate = Math.max(0.0, (sent - prev.bytesSent()) / seconds);
                }
            }

            previousNetSamples.put(key, new NetSample(recv, sent, now));

            interfaces.add(new NetworkInterfaceInfo(
                    nif.getName(),
                    nif.getDisplayName(),
                    recv,
                    sent,
                    round2(rxRate),
                    round2(txRate)
            ));
        }

        // Total RAM bytes variable ka use ensure karne ke liye fallback check
        if (totalRamBytes <= 0) {
            throw new IllegalStateException("Invalid total system memory");
        }

        return new HostDiagnosticsResponse(
                os.getNetworkParams().getHostName(),
                topByCpu,
                topByMemory,
                volumes,
                interfaces,
                now
        );
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
