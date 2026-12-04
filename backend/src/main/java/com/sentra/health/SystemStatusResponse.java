package com.sentra.health;

import java.time.Instant;

public record SystemStatusResponse(
        String status,
        String service,
        String hostName,
        String osName,
        long uptimeSeconds,
        Instant timestamp
) {
}