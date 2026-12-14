package com.dayview.user;

import com.dayview.common.ApiException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class SignupTest {
    @Test
    void onlyMatchingHashIsPassedToPersistence() throws Exception {
        var users = mock(UserRepository.class);
        var request = new SignUpRequest(" user@EXAMPLE.invalid ", " user ", UUID.randomUUID() + "A!1a");
        try (var factory = Validation.buildDefaultValidatorFactory()) {
            var auth = new AuthService(users, factory.getValidator());
            when(users.saveAndFlush(any(User.class))).thenAnswer(call -> {
                User row = call.getArgument(0);
                ReflectionTestUtils.setField(row, "id", 123L);
                return row;
            });
            var result = auth.signup(request);
            var capture = ArgumentCaptor.forClass(User.class);
            verify(users).saveAndFlush(capture.capture());
            String hash = (String) ReflectionTestUtils.getField(capture.getValue(), "passwordHash");
            assertTrue(new BCryptPasswordEncoder().matches(request.password(), hash));
            assertEquals("user@example.invalid", result.email());
            assertEquals("user", result.nickname());
            String json = new ObjectMapper().writeValueAsString(result);
            assertFalse(json.contains(request.password()) || json.contains(hash));
            assertFalse(request.toString().contains(request.password()));
            doThrow(new DataIntegrityViolationException("unrelated")).when(users).saveAndFlush(any());
            assertThrows(DataIntegrityViolationException.class, () -> auth.signup(request));
            assertThrows(ApiException.class, () -> auth.signup(
                    new SignUpRequest(request.email(), request.nickname(), request.password() + "한".repeat(11))));
        }
    }
}
