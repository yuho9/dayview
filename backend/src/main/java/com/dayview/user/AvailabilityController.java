package com.dayview.user;

import com.dayview.common.ApiResponse;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.*;

@Profile({"dev", "prod"})
@RestController
@RequestMapping("/api/v1/auth")
public class AvailabilityController {
    private final AuthService auth;

    public AvailabilityController(AuthService auth) {
        this.auth = auth;
    }

    public record Availability(boolean available) {}

    @GetMapping("/check-email")
    public ApiResponse<Availability> email(@RequestParam String email) {
        return new ApiResponse<>(new Availability(auth.emailAvailable(email)));
    }

    @GetMapping("/check-nickname")
    public ApiResponse<Availability> nickname(@RequestParam String nickname) {
        return new ApiResponse<>(new Availability(auth.nicknameAvailable(nickname)));
    }
}
