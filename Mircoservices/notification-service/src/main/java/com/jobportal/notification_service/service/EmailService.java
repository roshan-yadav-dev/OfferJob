package com.jobportal.notification_service.service;

import com.jobportal.notification_service.dto.ApplicationStatusRequest;

public interface EmailService {

    void sendApplicationStatusEmail(
        ApplicationStatusRequest request
);
}
