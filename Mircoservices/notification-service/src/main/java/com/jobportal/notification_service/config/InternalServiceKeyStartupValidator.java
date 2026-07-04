package com.jobportal.notification_service.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

@Component
public class InternalServiceKeyStartupValidator implements ApplicationRunner {

    private final Environment environment;

    @Value("${NOTIFICATION_SERVICE_INTERNAL_KEY:}")
    private String internalServiceKey;

    public InternalServiceKeyStartupValidator(Environment environment) {
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (
                environment.acceptsProfiles(Profiles.of("production", "prod"))
                        && (internalServiceKey == null || internalServiceKey.trim().isBlank())
        ) {
            throw new IllegalStateException(
                    "NOTIFICATION_SERVICE_INTERNAL_KEY is required in production"
            );
        }
    }
}
