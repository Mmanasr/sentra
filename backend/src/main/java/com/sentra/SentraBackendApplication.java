package com.sentra;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SentraBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(SentraBackendApplication.class, args);
    }
}