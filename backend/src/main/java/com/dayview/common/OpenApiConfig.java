package com.dayview.common;

import io.swagger.v3.oas.models.*;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.*;
import io.swagger.v3.oas.models.responses.ApiResponses;
import io.swagger.v3.oas.models.security.*;
import java.util.*;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.context.annotation.*;

@Configuration
@Profile("dev & !prod")
class OpenApiConfig {
    private static final String JSON = "application/json";
    private static final String AUTH = "Authentication";
    private static final String USER = "Users";
    private static final String REVIEW = "Reviews";
    private static final String PUBLIC = "Public Share";
    private static final String CATALOG = "Catalog";
    private static final String COOKIE = "허용된 Origin 및 GET /auth/csrf의 HttpOnly XSRF-TOKEN 쿠키와 data.csrfToken을 담은 X-XSRF-TOKEN 헤더 필요. ";
    private static final String EMAIL = "양끝 공백 제거, 도메인 소문자, 이메일 형식 최대 254자";
    private static final String NICK = "양끝 공백 제거 후 1~30자, 제어 문자 금지";
    private static final String WRITE = "제목은 공백 불가, 감정 ID는 중복 없이 빈 배열 가능. 실제 카테고리와 감정만 허용. userId, shareSlug 지정 금지.";
    private static final String TIME = "2026-01-01T00:00:00Z";
    private static final String DAY = "2026-01-01";
    private static final Object PROFILE = Map.of("id", 1, "email", "demo@example.invalid", "nickname", "산책", "createdAt", TIME);
    private static final Object TOKEN = Map.of("accessToken", "[redacted]", "tokenType", "Bearer", "expiresIn", 900);
    private static final Object NAMED = Map.of("id", 1, "name", "음식");
    private static final Object SHARED = Map.of("title", "점심", "content", "따뜻한 수프", "category", "음식",
            "rating", 4, "emotions", List.of(), "experiencedDate", DAY);

    private static Map<String, Object> review() {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", 1);
        row.put("title", "점심");
        row.put("content", "따뜻한 수프");
        row.put("rating", 4);
        row.put("category", NAMED);
        row.put("emotions", List.of());
        row.put("experiencedDate", DAY);
        row.put("experiencedTime", null);
        row.put("visibility", "PRIVATE");
        row.put("shareSlug", null);
        row.put("createdAt", TIME);
        row.put("updatedAt", TIME);
        return row;
    }

    @Bean
    OpenAPI dayview() {
        var components = new Components().addSecuritySchemes("BearerJWT", new SecurityScheme()
                .type(SecurityScheme.Type.HTTP).scheme("bearer").bearerFormat("JWT"));
        components.addSecuritySchemes("CsrfCookie", cookie("XSRF-TOKEN"));
        components.addSecuritySchemes("RefreshCookie", cookie("dayview_refresh"));
        components.addSecuritySchemes("CsrfHeader", new SecurityScheme().type(SecurityScheme.Type.APIKEY)
                .in(SecurityScheme.In.HEADER).name("X-XSRF-TOKEN"));
        return new OpenAPI().components(components).info(new Info().title("DAYVIEW API").version("v1")
                .description("나의 하루를 리뷰하다. 개인 리뷰와 선택적 공개 공유 서비스. "
                        + "Swagger UI는 조회 전용이며 BearerJWT에 개발용 Access Token만 입력하세요. "
                        + "로그인·재발급·로그아웃은 허용된 프론트에서 실행하세요. "
                        + "인증 쿠키는 HttpOnly, SameSite=Strict, Path=/api/v1/auth입니다."));
    }

    private SecurityScheme cookie(String name) {
        return new SecurityScheme().type(SecurityScheme.Type.APIKEY).in(SecurityScheme.In.COOKIE).name(name);
    }

    @Bean
    OpenApiCustomizer contracts() {
        return api -> {
            var schemas = api.getComponents().getSchemas();
            schemas.put("Failure", new ObjectSchema().addProperty("error", new ObjectSchema()
                    .addProperty("code", new StringSchema()).addProperty("message", new StringSchema())
                    .addProperty("fields", new MapSchema().additionalProperties(new StringSchema()))
                    .required(List.of("code", "message", "fields"))).required(List.of("error")));
            schemas.forEach(OpenApiConfig::constraints);
            api.getPaths().forEach((path, item) -> item.readOperationsMap().forEach((method, op) -> {
                String key = method + " " + path.substring("/api/v1".length());
                switch (key) {
                    case "GET /auth/check-email" -> describe(key, op, AUTH, "이메일 사용 가능 여부", EMAIL, 200, Map.of("available", true), "400");
                    case "GET /auth/check-nickname" -> describe(key, op, AUTH, "닉네임 사용 가능 여부", NICK, 200, Map.of("available", true), "400");
                    case "GET /auth/csrf" -> describe(key, op, AUTH, "CSRF 발급", "쿠키를 보존하고 응답 값을 헤더에 전달한다.", 200, Map.of("csrfToken", "[redacted]"), "");
                    case "POST /auth/signup" -> describe(key, op, AUTH, "회원가입", "가입 후 별도 로그인 필요. 사전 중복 확인과 무관하게 유일성 검사.", 201, PROFILE, "400 409");
                    case "POST /auth/login" -> describe(key, op, AUTH, "로그인", COOKIE + "Access Token 15분, dayview_refresh 쿠키 7일. 잘못된 자격 증명은 401.", 200, TOKEN, "400 401");
                    case "POST /auth/refresh" -> describe(key, op, AUTH, "토큰 교체", COOKIE + "dayview_refresh 필수. 사용한 쿠키는 폐기.", 200, TOKEN, "401");
                    case "POST /auth/logout" -> describe(key, op, AUTH, "로그아웃", COOKIE + "dayview_refresh가 있으면 폐기하고 쿠키 삭제. 기존 JWT는 만료까지 유효.", 204, null, "");
                    case "GET /users/me" -> describe(key, op, USER, "내 정보", "현재 회원만 조회", 200, PROFILE, "");
                    case "PATCH /users/me" -> describe(key, op, USER, "닉네임 변경", NICK, 200, PROFILE, "400 409");
                    case "GET /categories" -> describe(key, op, CATALOG, "카테고리 목록", "등록 가능한 분류", 200, List.of(NAMED), "");
                    case "GET /emotions" -> describe(key, op, CATALOG, "감정 목록", "선택 가능한 감정", 200, List.of(Map.of("id", 1, "name", "행복")), "");
                    case "GET /reviews" -> describe(key, op, REVIEW, "내 리뷰 검색", "날짜·시간·ID 내림차순. 조건 간 AND, 감정 간 OR. from ≤ to.", 200,
                            Map.of("items", List.of(review()), "page", 0, "size", 6, "totalElements", 1, "totalPages", 1), "400");
                    case "GET /reviews/summary" -> describe(key, op, REVIEW, "내 기록 통계", "기록이 없으면 평균은 null", 200, Map.of("totalCount", 1, "averageRating", 4), "");
                    case "GET /reviews/calendar" -> describe(key, op, REVIEW, "월별 기록", "내 경험 날짜별 건수", 200, List.of(Map.of("date", DAY, "count", 1)), "400");
                    case "GET /reviews/{id}" -> describe(key, op, REVIEW, "내 리뷰 상세", "타인 소유도 404", 200, review(), "400 404");
                    case "POST /reviews" -> describe(key, op, REVIEW, "리뷰 생성", WRITE + " 공개 범위 생략 시 PRIVATE.", 201, review(), "400");
                    case "PUT /reviews/{id}" -> describe(key, op, REVIEW, "리뷰 전체 교체", WRITE + " 8개 필수. 본문·시간 미입력은 null. 비공개로 바꾸면 기존 링크 폐기.", 200, review(), "400 404");
                    case "DELETE /reviews/{id}" -> describe(key, op, REVIEW, "리뷰 삭제", "감정 연결 삭제 및 공유 종료", 204, null, "400 404");
                    case "GET /public/reviews/{slug}" -> describe(key, op, PUBLIC, "공유 리뷰 조회", "로그인 없이 PUBLIC만 조회. 폐기된 링크는 404. no-store, noindex, nofollow.", 200, SHARED, "404");
                    case "GET /reviews/category-counts" -> describe(key, op, REVIEW, "카테고리 집계", "month 생략 시 전체, 건수순", 200, List.of(Map.of("id",1,"name","음식","count",1)), "400");
                    case "POST /reviews/illustrated" -> describe(key, op, REVIEW, "사진 리뷰 생성", WRITE + " review JSON과 JPEG·PNG·WebP 최대 3장, 각 5MB 이하", 201, review(), "400 503");
                    case "PUT /reviews/{id}/illustrated" -> describe(key, op, REVIEW, "사진 리뷰 교체", WRITE + " review JSON, keep JSON 배열(기존 순서), files 추가. 총 3장 이하", 200, review(), "400 404 503");
                    case "GET /reviews/{id}/images/{image}" -> describe(key, op, REVIEW, "내 사진", "thumbnail=true로 축소본 조회", 200, null, "400 404");
                    case "GET /public/reviews/{slug}/images/{image}" -> describe(key, op, PUBLIC, "공개 사진", "현재 유효한 공유 링크만 접근", 200, null, "404");
                    default -> throw new IllegalStateException("Missing API documentation for " + key);
                }
            }));
        };
    }
    private static void describe(String key, Operation op, String tag, String title, String description,
                                 int status, Object example, String errors) {
        op.setTags(List.of(tag));
        op.summary(title).description(description);
        var security = new ArrayList<SecurityRequirement>();
        if (!tag.equals(AUTH) && !tag.equals(PUBLIC)) {
            security.add(new SecurityRequirement().addList("BearerJWT"));
            errors += " 401";
        } else if (Set.of("POST /auth/login", "POST /auth/logout", "POST /auth/refresh").contains(key)) {
            var policy = new SecurityRequirement().addList("CsrfCookie").addList("CsrfHeader");
            if (key.equals("POST /auth/refresh")) policy.addList("RefreshCookie");
            security.add(policy);
        }
        op.setSecurity(security);
        if (op.getParameters() != null) op.getParameters().forEach(p -> {
            String hint = switch (p.getName()) {
                case "page" -> "0 이상, 기본 0|0";
                case "size" -> "1~100, 기본 6|6";
                case "month" -> "YYYY-MM, 연도 1000~9999|2026-01";
                case "id", "categoryId" -> "양의 정수|1";
                case "thumbnail" -> "축소본|true";
                case "image", "slug" -> "소문자 UUID|00000000-0000-4000-8000-000000000000";
                case "keyword" -> "제목 또는 본문, 최대 1000자|점심";
                case "emotionIds" -> "양의 ID, 반복 또는 쉼표 구분|1";
                case "rating" -> "1~5 정수|4";
                case "visibility" -> "PRIVATE 또는 PUBLIC|PRIVATE";
                case "from", "to" -> "경험 날짜 경계 포함|" + DAY;
                case "email" -> EMAIL + "|demo@example.invalid";
                case "nickname" -> NICK + "|산책";
                default -> p.getName() + "|";
            };
            p.description(hint.substring(0, hint.indexOf('|'))).example(hint.substring(hint.indexOf('|') + 1));
        });
        var ok = op.getResponses().values().iterator().next();
        ok.setDescription(status == 204 ? "성공, 본문 없음" : title + " 성공");
        if (status == 204) ok.setContent(null);
        else if (example != null) {
            var media = ok.getContent().values().iterator().next();
            ok.setContent(new Content().addMediaType(JSON, media.example(Map.of("data", example))));
        }
        var responses = new ApiResponses().addApiResponse(String.valueOf(status), ok);
        for (String code : (errors + " 403 500").trim().split(" +")) {
            var examples = new MediaType().schema(new Schema<>().$ref("#/components/schemas/Failure"));
            var names = new ArrayList<String>();
            for (var reason : ApiException.Code.values()) {
                if (reason.status != Integer.parseInt(code) || tag.equals(USER) && reason == ApiException.Code.DUPLICATE_EMAIL) continue;
                names.add(reason.name());
                examples.addExamples(reason.name(), new io.swagger.v3.oas.models.examples.Example()
                        .value(Map.of("error", Map.of("code", reason.name(), "message", reason.message, "fields", Map.of()))));
            }
            responses.addApiResponse(code, new io.swagger.v3.oas.models.responses.ApiResponse()
                    .description(String.join(", ", names)).content(new Content().addMediaType(JSON, examples)));
        }
        if (key.endsWith("/illustrated")) {
            responses.addApiResponse("413", new io.swagger.v3.oas.models.responses.ApiResponse()
                    .description("사진 한 장 5MB 또는 전체 요청 16MB 초과"));
        }
        op.setResponses(responses);
    }

    // Swagger's heterogeneous property map exposes raw Schema values.
    @SuppressWarnings("unchecked")
    private static void constraints(String name, Schema<?> schema) {
        if (schema.getProperties() == null) return;
        var props = schema.getProperties();
        switch (name) {
            case "LoginRequest" -> schema.setRequired(List.of("email", "password"));
            case "SignUpRequest" -> schema.setRequired(List.of("email", "password", "nickname"));
            case "RenameRequest" -> schema.setRequired(List.of("nickname"));
            case "CreateReviewRequest" -> schema.setRequired(List.of("title","rating","categoryId","emotionIds","experiencedDate"));
            case "UpdateReviewRequest" -> schema.setRequired(new ArrayList<>(props.keySet()));
        }
        props.forEach((key, field) -> {
            switch (key) {
                case "email" -> field.description(EMAIL).format("email").example("demo@example.invalid");
                case "nickname" -> field.description(NICK).example("산책");
                case "password" -> field.writeOnly(true).format("password").example("[redacted]").description(
                        name.equals("SignUpRequest") ? "영문 대소문자, 숫자, ASCII 특수문자 필수. 8자 이상, UTF-8 72바이트 이하, 제어 문자 금지" : "가입 비밀번호");
                case "title" -> field.maxLength(50).minLength(1).example("점심");
                case "content" -> field.maxLength(1000).nullable(true).example("수프");
                case "rating" -> field.example(4);
                case "categoryId" -> field.minimum(java.math.BigDecimal.ONE).example(1);
                case "emotionIds" -> field.uniqueItems(true).example(List.of(1)).description("양의 감정 ID 목록");
                case "experiencedDate" -> field.format("date").description("YYYY-MM-DD, 연도 1000~9999").example(DAY);
                case "experiencedTime" -> field.nullable(true).description("HH:mm, 00:00~23:59").example("12:30");
                case "visibility" -> field.example("PRIVATE").description("PRIVATE 또는 PUBLIC");
                case "averageRating", "shareSlug" -> field.nullable(true);
            }
        });
    }
}
