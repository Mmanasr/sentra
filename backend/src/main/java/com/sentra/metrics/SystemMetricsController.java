package com.sentra.metrics;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@RestController
@RequestMapping("/api/v1/system")
public class SystemMetricsController {

    private final SystemMetricsService systemMetricsService;
    private final SystemMetricsHistoryRepository historyRepository;
    private final HostDiagnosticsService diagnosticsService;

    public SystemMetricsController(SystemMetricsService systemMetricsService,
                                   SystemMetricsHistoryRepository historyRepository,
                                   HostDiagnosticsService diagnosticsService) {
        this.systemMetricsService = systemMetricsService;
        this.historyRepository = historyRepository;
        this.diagnosticsService = diagnosticsService;
    }

    @GetMapping("/metrics")
    public SystemMetricsResponse getMetrics() {
        return systemMetricsService.getCurrentMetrics();
    }

    @GetMapping("/metrics/history")
    public List<SystemMetricsHistory> getMetricsHistory(
            @RequestParam(defaultValue = "1h") String range) {

        long hours = "24h".equalsIgnoreCase(range) ? 24 : 1;
        Instant since = Instant.now().minus(hours, ChronoUnit.HOURS);

        return historyRepository.findByRecordedAtAfterOrderByRecordedAtAsc(since);
    }

    @GetMapping("/diagnostics")
    public HostDiagnosticsResponse getDiagnostics() {
        return diagnosticsService.getDiagnostics();
    }
}