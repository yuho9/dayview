package com.dayview.user;

import com.dayview.common.ApiException;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.doReturn;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.NONE)
@EnabledIfEnvironmentVariable(named = "DAYVIEW_ISOLATED_TEST", matches = "true")
@EnabledIfEnvironmentVariable(named = "DB_URL", matches = "jdbc:mysql://127[.]0[.]0[.]1:[1-9][0-9]{4}/dayview")
class SignupConflictTest {
    @Autowired AuthService auth;
    @MockitoSpyBean UserRepository users;

    @Test
    void databaseEnforcesUniquenessWhenAvailabilityResultsAreStale() {
        // Simulate both checks completing before a competing insert. MySQL executes the real INSERTs.
        String email = "one@example.invalid";
        String nickname = "예시회원1";
        assertEquals(1L, users.countEmail(email));
        assertEquals(1L, users.countNickname(nickname));
        doReturn(0L).when(users).countEmail(email);
        doReturn(0L).when(users).countNickname(nickname);
        String password = UUID.randomUUID() + "aA1!";
        assertEquals("DUPLICATE_EMAIL", assertThrows(ApiException.class, () ->
                auth.signup(new SignUpRequest(email, "available", password))).getMessage());
        assertEquals("DUPLICATE_NICKNAME", assertThrows(ApiException.class, () ->
                auth.signup(new SignUpRequest("free@example.invalid", nickname, password))).getMessage());
    }
}
