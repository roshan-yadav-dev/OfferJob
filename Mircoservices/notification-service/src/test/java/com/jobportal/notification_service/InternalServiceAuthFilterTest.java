package com.jobportal.notification_service;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.ArgumentMatchers.any;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import com.jobportal.notification_service.dto.ApplicationStatusRequest;
import com.jobportal.notification_service.service.EmailService;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "NOTIFICATION_SERVICE_INTERNAL_KEY=test-notification-key"
})
class InternalServiceAuthFilterTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EmailService emailService;

    @Test
    void protectedEndpointRequiresInternalServiceKey() throws Exception {
        mockMvc.perform(post("/api/v1/notifications/application-status")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"to\":\"placeholder@example.test\",\"studentName\":\"Test Student\",\"jobTitle\":\"Backend Engineer\",\"status\":\"SHORTLISTED\"}"))
            .andExpect(status().isUnauthorized());

        verifyNoInteractions(emailService);
    }

    @Test
    void protectedEndpointRejectsInvalidKey() throws Exception {
        mockMvc.perform(post("/api/v1/notifications/application-status")
                .header("X-Internal-Service-Key", "wrong-key")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"to\":\"placeholder@example.test\",\"studentName\":\"Test Student\",\"jobTitle\":\"Backend Engineer\",\"status\":\"SHORTLISTED\"}"))
            .andExpect(status().isUnauthorized());

        verify(emailService, never()).sendApplicationStatusEmail(any(ApplicationStatusRequest.class));
    }

    @Test
    void protectedEndpointAcceptsValidKey() throws Exception {
        mockMvc.perform(post("/api/v1/notifications/application-status")
                .header("X-Internal-Service-Key", "test-notification-key")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"to\":\"placeholder@example.test\",\"studentName\":\"Test Student\",\"jobTitle\":\"Backend Engineer\",\"status\":\"SHORTLISTED\"}"))
            .andExpect(status().isOk());

        verify(emailService).sendApplicationStatusEmail(any(ApplicationStatusRequest.class));
    }

    @Test
    void genericEmailEndpointIsNotRegistered() throws Exception {
        mockMvc.perform(post("/api/v1/notifications/email")
                .header("X-Internal-Service-Key", "test-notification-key")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"to\":\"placeholder@example.test\",\"subject\":\"Hello\",\"message\":\"World\"}"))
            .andExpect(status().isNotFound());

        verifyNoInteractions(emailService);
    }

    @Test
    void publicHealthEndpointRemainsAccessible() throws Exception {
        mockMvc.perform(get("/health"))
            .andExpect(status().isOk());
    }
}
