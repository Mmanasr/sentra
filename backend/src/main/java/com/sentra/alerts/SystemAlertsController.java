package com.sentra.alerts;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/alerts")
public class SystemAlertsController {

    private final SystemAlertService alertService;

    public SystemAlertsController(SystemAlertService alertService) {
        this.alertService = alertService;
    }

    @GetMapping
    public List<SystemAlert> getAllAlerts() {
        return alertService.getAllAlerts();
    }

    @PatchMapping("/{id}/acknowledge")
    public SystemAlert acknowledgeAlert(@PathVariable Long id) {
        return alertService.acknowledgeAlert(id);
    }
}