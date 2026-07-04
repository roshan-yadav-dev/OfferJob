package com.jobportal.notification_service.service;

import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import com.jobportal.notification_service.dto.ApplicationStatusRequest;
import com.jobportal.notification_service.enums.NotificationState;
import com.jobportal.notification_service.exception.EmailSendingException;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailServiceImpl implements EmailService {

private final NotificationLogService logService;

private final TemplateEngine templateEngine;

private final BrevoEmailService brevoEmailService;

@Override
public void sendApplicationStatusEmail(
        ApplicationStatusRequest request
) {

    try {

        Context context = new Context();

        context.setVariable(
                "studentName",
                request.getStudentName()
        );

        context.setVariable(
                "jobTitle",
                request.getJobTitle()
        );

        String templateName =
                request.getStatus().name().equals("SHORTLISTED")
                        ? "shortlisted-template"
                        : "rejected-template";

        String htmlContent =
                templateEngine.process(
                        templateName,
                        context
                );

        brevoEmailService.sendEmail(
                request.getTo(),
                "Application Status Update",
                htmlContent
        );

        logService.saveLog(
                request.getTo(),
                "Application Status Update",
                htmlContent,
                "APPLICATION_STATUS",
                NotificationState.SENT
        );

    } catch (Exception ex) {

        log.warn("Application status email delivery failed");

        logService.saveLog(
                request.getTo(),
                "Application Status Update",
                ex.getMessage(),
                "APPLICATION_STATUS",
                NotificationState.FAILED
        );

        throw new EmailSendingException(
                "Failed to send status email",
                ex
        );
    }
}

}
