package com.dayview.user;

import com.dayview.common.ApiException;
import jakarta.validation.Validator;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static com.dayview.common.ApiException.Code.*;

@Service
public class AuthService {
    private final UserRepository users;
    private final Validator validator;
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
    private final String dummyHash = encoder.encode(UUID.randomUUID().toString());

    public AuthService(UserRepository users, Validator validator) {
        this.users = users;
        this.validator = validator;
    }

    private record EmailValue(@NotBlank @Email @Size(max = 254) String value) {}

    private String email(String raw) {
        String value = raw == null ? "" : raw.strip();
        int domain = value.lastIndexOf('@') + 1;
        value = value.substring(0, domain) + value.substring(domain).toLowerCase(Locale.ROOT);
        if (!validator.validate(new EmailValue(value)).isEmpty()) throw ApiException.invalid("email");
        return value;
    }

    private String nickname(String raw) {
        String value = raw == null ? "" : raw.strip();
        if (value.isBlank() || value.codePointCount(0, value.length()) > 30
                || value.codePoints().anyMatch(Character::isISOControl)) throw ApiException.invalid("nickname");
        return value;
    }

    public boolean emailAvailable(String raw) {
        return users.countEmail(email(raw)) == 0;
    }

    public boolean nicknameAvailable(String raw) {
        return users.countNickname(nickname(raw)) == 0;
    }

    private void validatePassword(String value) {
        if (value == null || value.length() > 72 || value.codePointCount(0, value.length()) < 8
                || !StandardCharsets.UTF_8.newEncoder().canEncode(value)
                || value.getBytes(StandardCharsets.UTF_8).length > 72
                || value.codePoints().anyMatch(Character::isISOControl)
                || !value.matches("(?s).*[A-Z].*") || !value.matches("(?s).*[a-z].*")
                || !value.matches("(?s).*[0-9].*") || !value.matches("(?s).*\\p{Punct}.*")) {
            throw new ApiException(INVALID_INPUT, Map.of("password",
                    "영문 대소문자, 숫자, 특수문자를 포함해 8자 이상, UTF-8 72바이트 이하로 입력해 주세요."));
        }
    }

    @Transactional
    public UserResponse signup(SignUpRequest request) {
        String email = email(request.email());
        String nickname = nickname(request.nickname());
        validatePassword(request.password());
        if (users.countEmail(email) != 0) throw new ApiException(DUPLICATE_EMAIL, Map.of());
        if (users.countNickname(nickname) != 0) throw new ApiException(DUPLICATE_NICKNAME, Map.of());
        var user = new User(email, nickname, encoder.encode(request.password()));
        return save(user);
    }

    private UserResponse save(User user) {
        try {
            return users.saveAndFlush(user).response();
        } catch (DataIntegrityViolationException ex) {
            // A concurrent insert can win after the availability checks. Inspect only the MySQL key suffix.
            if (ex.getMostSpecificCause() instanceof SQLException sql && sql.getErrorCode() == 1062
                    && "23000".equals(sql.getSQLState()) && sql.getMessage() != null) {
                String message = sql.getMessage();
                if (message.endsWith("'users.email'") || message.endsWith("'email'"))
                    throw new ApiException(DUPLICATE_EMAIL, Map.of());
                if (message.endsWith("'users.nickname'") || message.endsWith("'nickname'"))
                    throw new ApiException(DUPLICATE_NICKNAME, Map.of());
            }
            throw ex;
        }
    }

    long authenticate(String rawEmail, String password) {
        String normalized;
        try {
            normalized = email(rawEmail);
        } catch (ApiException invalid) {
            throw unauthorized();
        }
        if (password == null || password.length() > 72
                || password.getBytes(StandardCharsets.UTF_8).length > 72
                || !StandardCharsets.UTF_8.newEncoder().canEncode(password)) throw unauthorized();
        var user = users.findByEmail(normalized).orElse(null);
        boolean enabled = user != null && user.passwordHash().startsWith("$2");
        if (!encoder.matches(password, enabled ? user.passwordHash() : dummyHash) || !enabled)
            throw unauthorized();
        return user.id();
    }

    static ApiException unauthorized() {
        return new ApiException(UNAUTHORIZED, Map.of());
    }

    private User current() {
        return users.findById(com.dayview.security.CurrentUser.id()).orElseThrow(AuthService::unauthorized);
    }

    @Transactional(readOnly = true)
    public UserResponse me() {
        return current().response();
    }

    @Transactional
    public UserResponse rename(String raw) {
        var user = current();
        String value = nickname(raw);
        if (users.existsByNicknameAndIdNot(value, user.id()))
            throw new ApiException(DUPLICATE_NICKNAME, Map.of());
        user.rename(value);
        return save(user);
    }
}
