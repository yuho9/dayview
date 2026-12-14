package com.dayview.common;

import com.fasterxml.jackson.databind.JsonMappingException;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.ErrorResponse;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import static com.dayview.common.ApiException.Code.*;

@RestControllerAdvice
public class ApiExceptionHandler {
    record ErrorBody(String code, String message, Map<String, String> fields) {}
    record Failure(ErrorBody error) {}

    static void writeSecurityError(jakarta.servlet.http.HttpServletResponse response,
                                   com.fasterxml.jackson.databind.ObjectMapper mapper,
                                   ApiException.Code code) throws java.io.IOException {
        response.setStatus(code.status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        if (code == UNAUTHORIZED) response.setHeader("WWW-Authenticate", "Bearer");
        mapper.writeValue(response.getOutputStream(), new Failure(new ErrorBody(code.name(), code.message, Map.of())));
    }

    @ExceptionHandler(ApiException.class)
    ResponseEntity<Failure> handle(ApiException ex) {
        return ResponseEntity.status(ex.code.status)
                .body(new Failure(new ErrorBody(ex.code.name(), ex.code.message, ex.fields)));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    ResponseEntity<Failure> validation(MethodArgumentNotValidException ex) {
        var fields = new LinkedHashMap<String, String>();
        ex.getBindingResult().getFieldErrors().forEach(e ->
                fields.putIfAbsent(e.getField(), "형식 또는 허용 범위를 확인해 주세요."));
        return handle(new ApiException(INVALID_INPUT, fields));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    ResponseEntity<Failure> unreadable(HttpMessageNotReadableException ex) {
        if (ex.getCause() instanceof JsonMappingException json && !json.getPath().isEmpty()) {
            var field = json.getPath().getFirst().getFieldName();
            if (field != null && field.matches("email|nickname|password|title|content|rating|categoryId|emotionIds|experiencedDate|experiencedTime|visibility")) {
                return handle(ApiException.invalid(field));
            }
        }
        return handle(ApiException.invalid("body"));
    }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Failure> fallback(Exception ex) {
        if (ex instanceof MethodArgumentTypeMismatchException mismatch)
            return handle(ApiException.invalid(mismatch.getName()));
        if (ex instanceof MissingServletRequestParameterException missing)
            return handle(ApiException.invalid(missing.getParameterName()));
        if (ex instanceof ResponseStatusException status && status.getStatusCode().value() == 404)
            return handle(new ApiException(REVIEW_NOT_FOUND, Map.of()));
        if (ex instanceof ErrorResponse error && error.getStatusCode().is4xxClientError()) {
            return ResponseEntity.status(error.getStatusCode())
                    .body(new Failure(new ErrorBody(INVALID_INPUT.name(), INVALID_INPUT.message, Map.of())));
        }
        return handle(new ApiException(INTERNAL_SERVER_ERROR, Map.of()));
    }
}
