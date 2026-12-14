package com.dayview.user;

import com.dayview.common.ApiResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Profile({"dev", "prod"})
@RestController
@RequestMapping("/api/v1/users/me")
public class ProfileController {
    private final AuthService auth;

    public ProfileController(AuthService auth) { this.auth = auth; }

    public record RenameRequest(String nickname) {}

    @GetMapping
    public ApiResponse<UserResponse> me() {
        return new ApiResponse<>(auth.me());
    }

    @PatchMapping
    public ApiResponse<UserResponse> rename(@RequestBody RenameRequest body) {
        return new ApiResponse<>(auth.rename(body.nickname()));
    }
}
