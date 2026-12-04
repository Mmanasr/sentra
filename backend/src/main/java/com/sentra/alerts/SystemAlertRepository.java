package com.sentra.alerts;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

 @Repository
 public interface SystemAlertRepository extends JpaRepository<SystemAlert, Long> {

    List<SystemAlert> findAllByOrderByCreatedAtDesc();

    Optional<SystemAlert> findFirstByResourceTypeAndStatusInOrderByCreatedAtDesc(
            String resourceType, List<String> statuses);
}
