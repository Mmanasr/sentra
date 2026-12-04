package com.sentra.metrics;

import com.sentra.alerts.SystemAlertService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class SystemMetricsHistoryCollector {

    private final SystemMetricsService metricsService;
    private final SystemMetricsHistoryRepository historyRepository;
    private final SystemAlertService alertService;

    public SystemMetricsHistoryCollector(SystemMetricsService metricsService,
                                         SystemMetricsHistoryRepository historyRepository,
                                         SystemAlertService alertService) {
        this.metricsService = metricsService;
        this.historyRepository = historyRepository;
        this.alertService = alertService;
    }

    @Scheduled(fixedRate = 30000)
    public void collectAndStoreMetrics() {
        SystemMetricsResponse current = metricsService.getCurrentMetrics();

        SystemMetricsHistory record = new SystemMetricsHistory(
                current.cpuUsagePercent(),
                current.ramUsagePercent(),
                current.totalMemoryMb(),
                current.usedMemoryMb(),
                current.availableMemoryMb(),
                current.timestamp()
        );

        historyRepository.save(record);
        alertService.evaluateMetrics(current);
    }
}