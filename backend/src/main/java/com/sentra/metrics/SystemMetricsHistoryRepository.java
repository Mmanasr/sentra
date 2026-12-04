package com.sentra.metrics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.Instant;
import java.util.List;

public interface SystemMetricsHistoryRepository extends JpaRepository<SystemMetricsHistory, Long> {

    List<SystemMetricsHistory> findByRecordedAtAfterOrderByRecordedAtAsc(Instant since);
}
