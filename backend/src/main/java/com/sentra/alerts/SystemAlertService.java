package com.sentra.alerts;

import com.sentra.metrics.SystemMetricsResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Service
public class SystemAlertService {

    private static final double CPU_WARNING = 70.0;
    private static final double CPU_CRITICAL = 90.0;
    private static final double RAM_WARNING = 75.0;
    private static final double RAM_CRITICAL = 90.0;

    private static final List<String> OPEN_STATUSES = List.of("ACTIVE", "ACKNOWLEDGED");

    private final SystemAlertRepository alertRepository;

    public SystemAlertService(SystemAlertRepository alertRepository) {
        this.alertRepository = alertRepository;
    }

    public void evaluateMetrics(SystemMetricsResponse metrics) {
        evaluateResource("CPU", metrics.cpuUsagePercent(), CPU_WARNING, CPU_CRITICAL);
        evaluateResource("RAM", metrics.ramUsagePercent(), RAM_WARNING, RAM_CRITICAL);
    }

    private void evaluateResource(String resourceType, double value, double warning, double critical) {
        Optional<SystemAlert> openAlertOpt =
                alertRepository.findFirstByResourceTypeAndStatusInOrderByCreatedAtDesc(resourceType, OPEN_STATUSES);

        if (value < warning) {
            if (openAlertOpt.isPresent()) {
                SystemAlert alert = openAlertOpt.get();
                alert.setStatus("RECOVERED");
                alert.setRecoveredAt(Instant.now());
                alertRepository.save(alert);
            }
            return;
        }

        String severity = value >= critical ? "CRITICAL" : "WARNING";
        double threshold = value >= critical ? critical : warning;
        String message = String.format("%s usage is %s at %.2f%% (threshold: %.0f%%)",
                resourceType, severity, value, threshold);

        if (openAlertOpt.isPresent()) {
            SystemAlert existing = openAlertOpt.get();
            existing.setSeverity(severity);
            existing.setMetricValue(value);
            existing.setThresholdValue(threshold);
            existing.setMessage(message);
            alertRepository.save(existing);
        } else {
            SystemAlert newAlert = new SystemAlert(
                    resourceType, severity, "ACTIVE", value, threshold, message, Instant.now());
            alertRepository.save(newAlert);
        }
    }

    public List<SystemAlert> getAllAlerts() {
        return alertRepository.findAllByOrderByCreatedAtDesc();
    }

    public SystemAlert acknowledgeAlert(Long id) {
        SystemAlert alert = alertRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alert not found: " + id));

        if ("ACTIVE".equals(alert.getStatus())) {
            alert.setStatus("ACKNOWLEDGED");
            alert.setAcknowledgedAt(Instant.now());
            return alertRepository.save(alert);
        }
        return alert;
    }
}
