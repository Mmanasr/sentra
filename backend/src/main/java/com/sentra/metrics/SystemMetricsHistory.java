package com.sentra.metrics;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "system_metrics_history")
public class SystemMetricsHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "cpu_usage", nullable = false)
    private double cpuUsage;

    @Column(name = "ram_usage", nullable = false)
    private double ramUsage;

    @Column(name = "total_memory_mb", nullable = false)
    private double totalMemoryMb;

    @Column(name = "used_memory_mb", nullable = false)
    private double usedMemoryMb;

    @Column(name = "available_memory_mb", nullable = false)
    private double availableMemoryMb;

    @Column(name = "recorded_at", nullable = false)
    private Instant recordedAt;

    protected SystemMetricsHistory() {
        // JPA ko empty constructor chahiye hota hai
    }

    public SystemMetricsHistory(double cpuUsage, double ramUsage, double totalMemoryMb,
                                double usedMemoryMb, double availableMemoryMb, Instant recordedAt) {
        this.cpuUsage = cpuUsage;
        this.ramUsage = ramUsage;
        this.totalMemoryMb = totalMemoryMb;
        this.usedMemoryMb = usedMemoryMb;
        this.availableMemoryMb = availableMemoryMb;
        this.recordedAt = recordedAt;
    }

    public Long getId() { return id; }
    public double getCpuUsage() { return cpuUsage; }
    public double getRamUsage() { return ramUsage; }
    public double getTotalMemoryMb() { return totalMemoryMb; }
    public double getUsedMemoryMb() { return usedMemoryMb; }
    public double getAvailableMemoryMb() { return availableMemoryMb; }
    public Instant getRecordedAt() { return recordedAt; }
}
