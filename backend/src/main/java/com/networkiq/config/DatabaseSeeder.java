package com.networkiq.config;

import com.networkiq.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
@Slf4j
public class DatabaseSeeder implements CommandLineRunner {

    private final UserService userService;

    public DatabaseSeeder(UserService userService) {
        this.userService = userService;
    }

    @Override
    public void run(String... args) {
        log.info("Database Seeder running...");
        try {
            userService.seedDefaultUsers();
        } catch (Exception ex) {
            log.error("Database seeding failed (verify DB connectivity and credentials): {}", ex.getMessage(), ex);
        }
    }
}
