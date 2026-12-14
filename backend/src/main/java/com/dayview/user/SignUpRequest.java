package com.dayview.user;

import com.fasterxml.jackson.annotation.JsonProperty;

public record SignUpRequest(String email, String nickname,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String password) {
    @Override public String toString() { return "SignUpRequest[redacted]"; }
}
