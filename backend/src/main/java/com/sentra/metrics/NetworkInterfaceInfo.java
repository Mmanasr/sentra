package com.sentra.metrics;

public record NetworkInterfaceInfo(
        String name,
        String displayName,
        long bytesRecv,
        long bytesSent,
        double rxBytesPerSec,
        double txBytesPerSec
) {}