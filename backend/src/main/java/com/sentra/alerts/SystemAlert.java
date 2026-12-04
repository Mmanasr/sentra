package com.sentra.alerts;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "system_alerts")
public class SystemAlert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "resource_type", nullable = false, length = 20)
    private String resourceType; // CPU or RAM

    @Column(name = "severity", nullable = false, length = 20)
    private String severity; // WARNING or CRITICAL

    @Column(name = "status", nullable = false, length = 20)
    private String status; // ACTIVE, ACKNOWLEDGED, RECOVERED

    @Column(name = "metric_value", nullable = false)
    private double metricValue;

    @Column(name = "threshold_value", nullable = false)
    private double thresholdValue;

    @Column(name = "message", nullable = false, length = 255)
    private String message;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "acknowledged_at")
    private Instant acknowledgedAt;

    @Column(name = "recovered_at")
    private Instant recoveredAt;

    protected SystemAlert() {}

    public SystemAlert(String resourceType, String severity, String status,
                       double metricValue, double thresholdValue, String message, Instant createdAt) {
        this.resourceType = resourceType;
        this.severity = severity;
        this.status = status;
        this.metricValue = metricValue;
        this.thresholdValue = thresholdValue;
        this.message = message;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public String getResourceType() { return resourceType; }
    public String getSeverity() { return severity; }
    public String getStatus() { return status; }
    public double getMetricValue() { return metricValue; }
    public double getThresholdValue() { return thresholdValue; }
    public String getMessage() { return message; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getAcknowledgedAt() { return acknowledgedAt; }
    public Instant getRecoveredAt() { return recoveredAt; }

    public void setSeverity(String severity) { this.severity = severity; }
    public void setStatus(String status) { this.status = status; }
    public void setMetricValue(double metricValue) { this.metricValue = metricValue; }
    public void setThresholdValue(double thresholdValue) { this.thresholdValue = thresholdValue; }
    public void setMessage(String message) { this.message = message; }
    public void setAcknowledgedAt(Instant acknowledgedAt) { this.acknowledgedAt = acknowledgedAt; }
    public void setRecoveredAt(Instant recoveredAt) { this.recoveredAt = recoveredAt; }
}
