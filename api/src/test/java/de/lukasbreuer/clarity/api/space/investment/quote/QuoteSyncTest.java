package de.lukasbreuer.clarity.api.space.investment.quote;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;

final class QuoteSyncTest {
  private static final long DAY = 86_400_000L;
  private static final long NOON = 1797591600000L;

  @Test
  void keepsOnePricePerDaySinceThePositionWasAdded() {
    var ticks = List.of(new QuoteTick(NOON - DAY, new BigDecimal("1")),
      new QuoteTick(NOON, new BigDecimal("2")),
      new QuoteTick(NOON + 60_000, new BigDecimal("3")));
    var sync = new QuoteSync(null, null, null, null);
    assertEquals(Map.of(LocalDate.of(2026, 12, 18), new BigDecimal("3")),
      sync.daily(ticks, LocalDate.of(2026, 12, 18)));
  }
}