# DAYVIEW 관계도

MySQL 8.0.46 대상 설계안이다. 길이와 정밀도, NULL 및 검사 조건은 [데이터 사전](data-dictionary.md)을 따른다.

```mermaid
erDiagram
    users ||..o{ reviews : writes
    categories ||..o{ reviews : classifies
    reviews ||--o{ review_emotions : has
    emotion_tags ||--o{ review_emotions : labels
    users ||..o{ refresh_sessions : owns
    users {
        BIGINT id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR nickname UK
        DATETIME created_at
        DATETIME updated_at
    }
    categories {
        BIGINT id PK
        VARCHAR name UK
    }
    emotion_tags {
        BIGINT id PK
        VARCHAR name UK
    }
    reviews {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT category_id FK
        VARCHAR title
        VARCHAR content
        TINYINT rating
        DATE experienced_date
        TIME experienced_time
        VARCHAR visibility
        CHAR share_slug UK
        DATETIME created_at
        DATETIME updated_at
    }
    review_emotions {
        BIGINT review_id PK, FK
        BIGINT emotion_id PK, FK
    }
    refresh_sessions {
        BIGINT id PK
        BIGINT user_id FK
        CHAR token_hash UK
        DATETIME expires_at
        DATETIME revoked_at
        DATETIME created_at
    }
```

각 자식 행은 관계마다 부모를 정확히 하나 참조한다. 부모는 자식이 0개여도 된다. 점선은 부모 키가 자식 PK에 포함되지 않는 관계, 실선은 포함되는 관계다.

리뷰와 감정의 N:M 관계를 두 개의 1:N 관계로 분리했다. review_emotions의 두 PK 표시는 복합키 하나를 의미한다. 감정 미선택은 연결 행 0개로 표현한다.
