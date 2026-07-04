package com.jobportal.notification_service.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jobportal.notification_service.dto.ApiResponse;
import com.jobportal.notification_service.dto.ApplicationStatusRequest;
import com.jobportal.notification_service.service.EmailService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final EmailService emailService;

    @PostMapping("/application-status")
    public ApiResponse sendApplicationStatusNotification(
            @Valid
            @RequestBody
            ApplicationStatusRequest request
    ) {

        emailService.sendApplicationStatusEmail(
                request
        );

        return new ApiResponse(
                true,
                "Application status email sent successfully"
        );
    }
}
