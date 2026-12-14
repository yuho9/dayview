package com.dayview.user;

import com.dayview.common.ApiException;
import jakarta.validation.Validation;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class AuthPolicyTest {
    private final UserRepository users = mock(UserRepository.class);
    private final AuthService auth = new AuthService(users, Validation.buildDefaultValidatorFactory().getValidator());
    private static final String EMAIL = "policy@example.invalid";

    @Test
    void existingEmailAfterDomainNormalizationRejectsSignupBeforeInsert() {
        when(users.countEmail(EMAIL)).thenReturn(1L);
        var input = new SignUpRequest(" policy@EXAMPLE.invalid ", "test", UUID.randomUUID() + "Aa1!");

        var failure = assertThrows(ApiException.class, () -> auth.signup(input));

        assertEquals("DUPLICATE_EMAIL", failure.getMessage());
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void existingNicknameAfterTrimRejectsSignupBeforeInsert() {
        when(users.countNickname("taken")).thenReturn(1L);
        var input = new SignUpRequest(EMAIL, " taken ", UUID.randomUUID() + "Aa1!");

        var failure = assertThrows(ApiException.class, () -> auth.signup(input));

        assertEquals("DUPLICATE_NICKNAME", failure.getMessage());
        verify(users, never()).saveAndFlush(any());
    }

    @Test
    void wrongPasswordAndAbsentAccountHaveSameError() {
        String hash = new BCryptPasswordEncoder().encode(UUID.randomUUID().toString());
        when(users.findByEmail(EMAIL)).thenReturn(Optional.of(new User(EMAIL, "test", hash)));

        for (String email : java.util.List.of(EMAIL, "missing@example.invalid")) {
            var failure = assertThrows(ApiException.class, () -> auth.authenticate(email, UUID.randomUUID().toString()));
            assertEquals("UNAUTHORIZED", failure.getMessage());
        }
    }

    @Test
    void conflictingRenameDoesNotMutateOrPersistCurrentUser() {
        var user = mock(User.class);
        when(user.id()).thenReturn(7L);
        when(users.findById(7L)).thenReturn(Optional.of(user));
        when(users.existsByNicknameAndIdNot("taken", 7L)).thenReturn(true);

        try (var current = mockStatic(com.dayview.security.CurrentUser.class)) {
            current.when(com.dayview.security.CurrentUser::id).thenReturn(7L);
            var failure = assertThrows(ApiException.class, () -> auth.rename(" taken "));
            assertEquals("DUPLICATE_NICKNAME", failure.getMessage());
        }

        verify(user, never()).rename(any());
        verify(users, never()).saveAndFlush(any());
    }
}
