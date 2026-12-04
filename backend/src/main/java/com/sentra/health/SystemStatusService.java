package com.sentra.health;

import org.springframework.stereotype.Service;

import java.lang.management.ManagementFactory;
import java.net.InetAddress;
import java.time.Instant;

@Service
public class SystemStatusService {

    public SystemStatusResponse getSystemStatus() {
        String hostName = resolveHostName();
        String osName = System.getProperty("os.name") + " (" + System.getProperty("os.arch") + ")";
        long uptimeSeconds = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;

        return new SystemStatusResponse(
                "UP",
                "sentra-backend",
                hostName,
                osName,
                uptimeSeconds,
                Instant.now()
        );
    }

    private String resolveHostName() {
        try {
            return InetAddress.getLocalHost().getHostName();
        } catch (Exception e) {
            return "unknown-host";
        }
    }
}
