package com.dayview.user;

import com.dayview.common.ApiException;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RefreshSessionTest {
    @Test
    void expiryIsExclusiveAndConsumptionIsSingleUse() {
        var now = LocalDateTime.of(2026, 12, 1, 0, 0);
        var expired = new RefreshSession(42, null, now);
        assertThrows(ApiException.class, () -> expired.consume(now.plusDays(7)));
        var active = new RefreshSession(42, null, now);
        assertEquals(42, active.consume(now.plusDays(6)));
        assertThrows(ApiException.class, () -> active.consume(now.plusDays(6)));
        var revoked = new RefreshSession(42, null, now);
        revoked.revoke(now);
        assertThrows(ApiException.class, () -> revoked.consume(now));
    }
}
