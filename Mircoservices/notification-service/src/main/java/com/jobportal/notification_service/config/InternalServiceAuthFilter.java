package com.jobportal.notification_service.config;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class InternalServiceAuthFilter extends OncePerRequestFilter {

    private static final String HEADER_NAME = "X-Internal-Service-Key";
    private static final String PROTECTED_PATH_PREFIX = "/api/v1/notifications";

    @Value("${NOTIFICATION_SERVICE_INTERNAL_KEY:}")
    private String internalServiceKey;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith(PROTECTED_PATH_PREFIX);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String expectedKey = normalize(internalServiceKey);
        String suppliedKey = normalize(request.getHeader(HEADER_NAME));

        if (
                expectedKey.isBlank()
                        || suppliedKey.isBlank()
                        || !constantTimeEquals(expectedKey, suppliedKey)
        ) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.getWriter().write("{\"success\":false,\"message\":\"Unauthorized\"}");
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim();
    }

    private boolean constantTimeEquals(String expectedKey, String suppliedKey) {
        return MessageDigest.isEqual(
                expectedKey.getBytes(StandardCharsets.UTF_8),
                suppliedKey.getBytes(StandardCharsets.UTF_8)
        );
    }
}
