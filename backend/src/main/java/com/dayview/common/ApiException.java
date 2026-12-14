package com.dayview.common;

import java.util.Map;

public class ApiException extends RuntimeException {
    public enum Code {
        UNAUTHORIZED(401, "인증이 필요하거나 인증 정보가 올바르지 않습니다."),
        FORBIDDEN(403, "요청이 허용되지 않습니다."),
        INVALID_INPUT(400, "입력값을 확인해 주세요."),
        REVIEW_NOT_FOUND(404, "리뷰를 찾을 수 없습니다."),
        DUPLICATE_EMAIL(409, "이미 사용 중인 이메일입니다."),
        DUPLICATE_NICKNAME(409, "이미 사용 중인 닉네임입니다."),
        IMAGE_STORAGE_UNAVAILABLE(503, "사진 저장을 준비 중입니다."),
        INTERNAL_SERVER_ERROR(500, "서버 오류가 발생했습니다.");

        final int status;
        final String message;

        Code(int status, String message) {
            this.status = status;
            this.message = message;
        }
    }

    final Code code;
    final Map<String, String> fields;

    public ApiException(Code code, Map<String, String> fields) {
        super(code.name());
        this.code = code;
        this.fields = Map.copyOf(fields);
    }

    public static ApiException invalid(String field) {
        return new ApiException(Code.INVALID_INPUT, Map.of(field, "입력값을 확인해 주세요."));
    }
}
